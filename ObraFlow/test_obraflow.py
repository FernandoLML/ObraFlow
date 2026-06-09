import os
import sys
from playwright.sync_api import sync_playwright

# Resolve absolute paths for the local HTML files
ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
INDEX_URL = f"file:///{os.path.join(ROOT_DIR, 'index.html').replace(os.sep, '/')}"
DASHBOARD_URL = f"file:///{os.path.join(ROOT_DIR, 'dashboard.html').replace(os.sep, '/')}"

class ObraFlowTestRunner:
    def __init__(self):
        self.passed_tests = 0
        self.failed_tests = 0

    def assert_equals(self, actual, expected, test_name):
        if actual == expected:
            print(f"✅ PASSED: {test_name}")
            self.passed_tests += 1
        else:
            print(f"❌ FAILED: {test_name}")
            print(f"   Expected: {expected}")
            print(f"   Actual:   {actual}")
            self.failed_tests += 1

    def assert_true(self, condition, test_name):
        if condition:
            print(f"✅ PASSED: {test_name}")
            self.passed_tests += 1
        else:
            print(f"❌ FAILED: {test_name}")
            self.failed_tests += 1

    def run_all(self):
        print("=== INICIANDO TESTES DO OBRAFLOW (TDD / INTEGRATION) ===")
        
        with sync_playwright() as p:
            # Launch chromium in headless mode
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={'width': 1280, 'height': 800})
            
            try:
                # -------------------------------------------------------------
                # TEST 1: Landing Page Loads & Neon Styling Check
                # -------------------------------------------------------------
                page.goto(INDEX_URL)
                page.wait_for_load_state("networkidle")
                
                title = page.title()
                self.assert_equals(title, "ObraFlow | Gerenciador Inteligente de Obras e Materiais", "Landing page title correct")
                
                # Check for neon theme variables applied (verifying index.css loading)
                primary_color_exists = page.evaluate("() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")
                self.assert_true("102" in primary_color_exists or "39FF14" in primary_color_exists or "rgba" in primary_color_exists or primary_color_exists != "", "CSS Custom Variables (Primary Neon Green) loaded")

                # Verify navigation CTA links to dashboard
                nav_cta = page.locator("text=Entrar no Painel").first
                self.assert_equals(nav_cta.get_attribute("href"), "dashboard.html", "Header CTA links to dashboard.html")
                
                # -------------------------------------------------------------
                # TEST 2: Navigate to Dashboard Page
                # -------------------------------------------------------------
                page.goto(DASHBOARD_URL)
                page.wait_for_load_state("networkidle")
                
                dash_title = page.title()
                self.assert_equals(dash_title, "ObraFlow | Painel Operacional - Insumos e Etapas", "Dashboard title correct")
                
                # Verify initial state (0 items, upload card visible, file card hidden)
                initial_count = page.locator("#materials-count-badge").text_content()
                self.assert_equals(initial_count, "0 itens", "Initial material count badge is 0")
                
                upload_visible = page.locator("#upload-card").is_visible()
                self.assert_true(upload_visible, "Upload prompt is visible initially")
                
                file_card_hidden = not page.locator("#active-file-card").is_visible()
                self.assert_true(file_card_hidden, "Active file info card is hidden initially")

                # -------------------------------------------------------------
                # TEST 3: Trigger IA OCR Document Extraction
                # -------------------------------------------------------------
                # Click the load sample button
                page.click("#btn-load-dashboard-sample")
                
                # Wait for scan animation and materials load (max 4 seconds)
                page.wait_for_selector("#active-file-card", state="visible", timeout=5000)
                
                file_name = page.locator("#active-file-name").text_content()
                self.assert_equals(file_name, "Memorial_Residencial_Alfa.pdf", "Correct simulated file loaded")
                
                # Verify list is populated (should be 5 items now)
                loaded_count = page.locator("#materials-count-badge").text_content()
                self.assert_equals(loaded_count, "5 itens", "Material count badge updated to 5 after extraction")
                
                # Verify the first item is 'Cimento CP-II'
                first_material = page.locator(".dashboard-material-card h5").first.text_content()
                self.assert_equals(first_material, "Cimento CP-II", "First extracted material is 'Cimento CP-II'")

                # -------------------------------------------------------------
                # TEST 4: Material Allocation (TDD core logic check)
                # -------------------------------------------------------------
                # Initially check Fundação count is 0
                fundacao_count = page.locator("#badge-fundacao").text_content() if page.locator("#badge-fundacao").count() > 0 else page.locator(".stage-item-count-badge").first.text_content()
                self.assert_equals(fundacao_count, "0", "Fundação stage has 0 items initially")
                
                # Click on the first material card ("Cimento CP-II")
                page.locator(".dashboard-material-card").first.click()
                
                # Click on the first stage card ("1. Fundação")
                page.locator(".dashboard-stage-card").first.click()
                
                # Verify that it is now allocated: status badge changes to linked
                status_badge = page.locator(".dashboard-material-card .material-badge-status").first.text_content().strip()
                self.assert_equals(status_badge, "Fundação", "Material status badge updated to linked stage name")
                
                # Verify stage item count becomes 1
                updated_fundacao_count = page.locator(".stage-item-count-badge").first.text_content()
                self.assert_equals(updated_fundacao_count, "1", "Fundação stage item count updated to 1")
                
                # Verify bottom bar status bar
                bottom_status = page.locator("#allocated-count-text").text_content()
                self.assert_equals(bottom_status, "1 de 5 insumos vinculados a etapas da obra.", "Bottom summary text updated")
                
                # -------------------------------------------------------------
                # TEST 5: Dynamic Stage Creation
                # -------------------------------------------------------------
                initial_stages_count = page.locator(".dashboard-stage-card").count()
                self.assert_equals(initial_stages_count, 3, "There are initially 3 stages cards")
                
                # Click 'Nova Etapa'
                page.click("#btn-toggle-add-stage")
                self.assert_true(page.locator("#add-stage-panel").is_visible(), "Add Stage Form is displayed")
                
                # Type stage name and save
                page.fill("#new-stage-input", "Instalacoes Hidraulicas")
                page.click("#btn-save-stage")
                
                # Verify new stage card added
                page.wait_for_timeout(300)
                final_stages_count = page.locator(".dashboard-stage-card").count()
                self.assert_equals(final_stages_count, 4, "A 4th stage card was dynamically added")
                
                new_stage_title = page.locator(".dashboard-stage-card .stage-card-title").last.text_content().strip()
                self.assert_equals(new_stage_title, "4. Instalacoes Hidraulicas", "Dynamic stage has correct formatted name")

                # -------------------------------------------------------------
                # TEST 6: Link material to dynamic stage & check Export Button
                # -------------------------------------------------------------
                # Select 'Tijolo Cerâmico 8 Furos' (third item, index 2)
                page.locator(".dashboard-material-card").nth(2).click()
                # Click the newly added stage (4th stage, index 3)
                page.locator(".dashboard-stage-card").nth(3).click()
                
                # Verify bottom status updates to 2 linked items
                bottom_status_2 = page.locator("#allocated-count-text").text_content()
                self.assert_equals(bottom_status_2, "2 de 5 insumos vinculados a etapas da obra.", "Summary count updated to 2")
                
                # Verify export button is enabled
                export_enabled = page.locator("#btn-dashboard-export").is_enabled()
                self.assert_true(export_enabled, "Export CSV button is enabled after linking materials")

            except Exception as e:
                print(f"💥 EXCEPTION OCCURRED DURING TEST RUN: {e}")
                self.failed_tests += 1
            finally:
                browser.close()
                
        # -------------------------------------------------------------
        # REPORT RESULTS
        # -------------------------------------------------------------
        print("\n=== RESUMO DA EXECUÇÃO ===")
        print(f"Passados: {self.passed_tests}")
        print(f"Falhados: {self.failed_tests}")
        total = self.passed_tests + self.failed_tests
        print(f"Total de testes executados: {total}")
        
        if self.failed_tests > 0:
            print("❌ TEST SUITE FAILED!")
            return False
        else:
            print("🎉 ALL TESTS PASSED SUCCESSFULLY!")
            return True

if __name__ == "__main__":
    runner = ObraFlowTestRunner()
    success = runner.run_all()
    sys.exit(0 if success else 1)
