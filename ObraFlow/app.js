// Initialize Lucide icons on load
document.addEventListener("DOMContentLoaded", () => {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    initSimulator();
});

// Mock database of extracted materials
const initialMockMaterials = [
    { id: 1, name: "Cimento CP-II", quantity: 80, unit: "Sacos", status: "pending", stageName: null, stageId: null },
    { id: 2, name: "Areia Lavada Média", quantity: 15, unit: "m³", status: "pending", stageName: null, stageId: null },
    { id: 3, name: "Tijolo Cerâmico 8 Furos", quantity: 5000, unit: "Unidades", status: "pending", stageName: null, stageId: null },
    { id: 4, name: "Argamassa AC-II", quantity: 45, unit: "Sacos", status: "pending", stageName: null, stageId: null },
    { id: 5, name: "Vergalhão CA-50 10mm", quantity: 120, unit: "Metros", status: "pending", stageName: null, stageId: null }
];

function initSimulator() {
    let currentStep = 1;
    let materials = [];
    let selectedMaterialId = null;

    // DOM Elements
    const uploadDropzone = document.getElementById("upload-dropzone");
    const fileInput = document.getElementById("file-input");
    const btnLoadSample = document.getElementById("btn-load-sample");
    const scanningOverlay = document.getElementById("scanning-overlay");
    const progressBarFill = document.getElementById("progress-bar-fill");
    const scanningStatus = document.getElementById("scanning-status");
    
    const panelStep1 = document.getElementById("panel-step-1");
    const panelStep2 = document.getElementById("panel-step-2");
    const panelStep3 = document.getElementById("panel-step-3");

    const stepInd1 = document.getElementById("step-ind-1");
    const stepInd2 = document.getElementById("step-ind-2");
    const stepInd3 = document.getElementById("step-ind-3");
    const stepLine1 = document.getElementById("step-line-1");
    const stepLine2 = document.getElementById("step-line-2");

    const extractedMaterialsList = document.getElementById("extracted-materials-list");
    const materialsCountBadge = document.getElementById("materials-count");
    const selectionStatusBox = document.getElementById("selection-status-box");
    const btnGoTo3 = document.getElementById("btn-go-to-3");
    
    // Navigation inside simulator
    const btnBackTo1 = document.getElementById("btn-back-to-1");
    const btnBackTo2 = document.getElementById("btn-back-to-2");
    const btnExportCsv = document.getElementById("btn-export-csv");

    // Stage cards
    const stageCards = document.querySelectorAll(".stage-drop-card");

    // 1. File Upload / Sample Click
    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            startScanningSimulation();
        }
    });

    uploadDropzone.addEventListener("click", (e) => {
        // Prevent click trigger if button was clicked directly
        if (e.target.tagName !== "BUTTON" && e.target.id !== "btn-load-sample") {
            fileInput.click();
        }
    });

    btnLoadSample.addEventListener("click", (e) => {
        e.stopPropagation();
        startScanningSimulation();
    });

    // 2. Navigation events
    btnBackTo1.addEventListener("click", () => {
        goToStep(1);
    });

    btnBackTo2.addEventListener("click", () => {
        goToStep(2);
    });

    btnGoTo3.addEventListener("click", () => {
        goToStep(3);
    });

    btnExportCsv.addEventListener("click", () => {
        exportToCSV();
    });

    // 3. Scanning Simulation
    function startScanningSimulation() {
        uploadDropzone.classList.add("hidden");
        scanningOverlay.classList.remove("hidden");
        progressBarFill.style.width = "0%";
        
        let progress = 0;
        const interval = setInterval(() => {
            progress += 2;
            progressBarFill.style.width = `${progress}%`;
            
            // Dynamic text updates based on progress
            if (progress < 25) {
                scanningStatus.textContent = "Lendo linhas do arquivo e tabelas...";
            } else if (progress < 55) {
                scanningStatus.textContent = "Identificando itens de materiais e volumes...";
            } else if (progress < 80) {
                scanningStatus.textContent = "Estruturando quantidades e unidades de medida...";
            } else if (progress < 95) {
                scanningStatus.textContent = "Validando dados de extração via IA...";
            } else {
                scanningStatus.textContent = "Concluindo extração...";
            }

            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    // Initialize materials from the mockup copy
                    materials = JSON.parse(JSON.stringify(initialMockMaterials));
                    renderMaterials();
                    resetAllocations();
                    scanningOverlay.classList.add("hidden");
                    uploadDropzone.classList.remove("hidden");
                    goToStep(2);
                }, 400);
            }
        }, 50);
    }

    // 4. Step Manager
    function goToStep(step) {
        currentStep = step;
        
        // Hide all panels
        panelStep1.classList.remove("active");
        panelStep2.classList.remove("active");
        panelStep3.classList.remove("active");

        // Reset indicator classes
        stepInd1.className = "indicator-step";
        stepInd2.className = "indicator-step";
        stepInd3.className = "indicator-step";
        stepLine1.className = "indicator-line";
        stepLine2.className = "indicator-line";

        if (step === 1) {
            panelStep1.classList.add("active");
            stepInd1.classList.add("active");
        } else if (step === 2) {
            panelStep2.classList.add("active");
            stepInd1.classList.add("completed");
            stepLine1.classList.add("active");
            stepInd2.classList.add("active");
            
            // Update the advance button status
            checkAdvanceStatus();
        } else if (step === 3) {
            panelStep3.classList.add("active");
            stepInd1.classList.add("completed");
            stepLine1.classList.add("active");
            stepInd2.classList.add("completed");
            stepLine2.classList.add("active");
            stepInd3.classList.add("active");
            
            renderFinalShoppingList();
        }
        
        // Re-trigger icon updates for newly displayed elements
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    // 5. Render Materials List (Step 2)
    function renderMaterials() {
        extractedMaterialsList.innerHTML = "";
        materialsCountBadge.textContent = `${materials.length} itens`;

        materials.forEach(material => {
            const card = document.createElement("div");
            card.className = `material-select-card ${selectedMaterialId === material.id ? 'selected' : ''}`;
            card.setAttribute("data-id", material.id);

            const isLinked = material.status === "linked";
            
            card.innerHTML = `
                <div class="material-details">
                    <h5>${material.name}</h5>
                    <span>${material.quantity} ${material.unit}</span>
                </div>
                <span class="material-status-badge ${isLinked ? 'linked' : 'pending'}">
                    ${isLinked ? `<i data-lucide="check" style="width:12px;height:12px;display:inline-block;vertical-align:middle;margin-right:2px;"></i> ${material.stageName}` : 'Pendente'}
                </span>
            `;

            card.addEventListener("click", () => {
                selectMaterial(material.id);
            });

            extractedMaterialsList.appendChild(card);
        });

        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    // 6. Select Material
    function selectMaterial(id) {
        selectedMaterialId = id;
        
        // Highlight active cards
        document.querySelectorAll(".material-select-card").forEach(card => {
            const cardId = parseInt(card.getAttribute("data-id"));
            if (cardId === id) {
                card.classList.add("selected");
            } else {
                card.classList.remove("selected");
            }
        });

        const mat = materials.find(m => m.id === id);
        if (mat) {
            selectionStatusBox.classList.add("active");
            selectionStatusBox.innerHTML = `
                <p style="font-weight:600;color:var(--secondary);margin-bottom:4px;">Item Selecionado:</p>
                <p style="font-size:0.9rem;">${mat.name} (${mat.quantity} ${mat.unit})</p>
                <p style="font-size:0.75rem;margin-top:6px;opacity:0.8;">Clique em uma etapa da obra ao lado para vincular este item.</p>
            `;
            
            // Add visual cue (glow) to stage cards to highlight that they can be clicked
            stageCards.forEach(card => card.classList.add("highlight-target"));
        }
    }

    // 7. Link material to Stage
    stageCards.forEach(card => {
        card.addEventListener("click", () => {
            if (selectedMaterialId === null) {
                // Flash visual warning on selection status box
                selectionStatusBox.style.borderColor = "var(--secondary)";
                setTimeout(() => {
                    selectionStatusBox.style.borderColor = "var(--border-color)";
                }, 300);
                return;
            }

            const stageId = card.getAttribute("data-stage");
            const stageName = card.querySelector("h5").textContent.trim();
            
            // Link material in state
            materials = materials.map(mat => {
                if (mat.id === selectedMaterialId) {
                    return {
                        ...mat,
                        status: "linked",
                        stageId: stageId,
                        stageName: stageName
                    };
                }
                return mat;
            });

            // Clean up selection visual highlights
            selectedMaterialId = null;
            selectionStatusBox.classList.remove("active");
            selectionStatusBox.innerHTML = `<p>Nenhum item selecionado. Escolha um insumo para começar.</p>`;
            stageCards.forEach(c => c.classList.remove("highlight-target"));

            // Refresh view
            renderMaterials();
            updateStageAllocations();
            checkAdvanceStatus();
        });
    });

    // 8. Update stage allocations visual lists
    function updateStageAllocations() {
        const stages = ["fundacao", "alvenaria", "acabamento"];
        
        stages.forEach(stageId => {
            const container = document.getElementById(`allocations-${stageId}`);
            const badge = document.getElementById(`badge-${stageId}`);
            
            const allocated = materials.filter(m => m.stageId === stageId);
            badge.textContent = allocated.length;

            if (allocated.length === 0) {
                container.innerHTML = `<span class="empty-text">Vazio</span>`;
            } else {
                container.innerHTML = "";
                allocated.forEach(mat => {
                    const badgeElem = document.createElement("span");
                    badgeElem.className = "allocated-material-badge";
                    badgeElem.textContent = `${mat.name} (${mat.quantity})`;
                    container.appendChild(badgeElem);
                });
            }
        });
    }

    // Reset simulator state
    function resetAllocations() {
        selectedMaterialId = null;
        selectionStatusBox.classList.remove("active");
        selectionStatusBox.innerHTML = `<p>Nenhum item selecionado. Escolha um insumo para começar.</p>`;
        stageCards.forEach(c => {
            c.classList.remove("highlight-target");
        });
        updateStageAllocations();
    }

    // Check if at least one material is linked to advance to Step 3
    function checkAdvanceStatus() {
        const hasLinked = materials.some(m => m.status === "linked");
        btnGoTo3.disabled = !hasLinked;
    }

    // 9. Render Final Shopping List (Step 3)
    function renderFinalShoppingList() {
        const tbody = document.getElementById("shopping-list-tbody");
        tbody.innerHTML = "";

        const linkedMaterials = materials.filter(m => m.status === "linked");
        
        if (linkedMaterials.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">Nenhum material alocado a etapas.</td></tr>`;
            return;
        }

        linkedMaterials.forEach(mat => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td style="font-weight: 600; color: var(--text-main);">${mat.name}</td>
                <td>${mat.quantity} ${mat.unit}</td>
                <td>
                    <span style="display:inline-flex;align-items:center;gap:4px;color:var(--secondary);">
                        <i data-lucide="layers" style="width:12px;height:12px;"></i> ${mat.stageName}
                    </span>
                </td>
                <td><span class="tag tag-success">Pronto para Compra</span></td>
            `;
            tbody.appendChild(tr);
        });

        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    // 10. Generate and Download CSV File
    function exportToCSV() {
        const linkedMaterials = materials.filter(m => m.status === "linked");
        if (linkedMaterials.length === 0) return;

        // CSV Structure
        let csvContent = "\uFEFF"; // UTF-8 BOM for Excel compatibility
        csvContent += "Item;Quantidade;Unidade;Etapa da Obra;Status de Compra\n";
        
        linkedMaterials.forEach(mat => {
            csvContent += `"${mat.name}";"${mat.quantity}";"${mat.unit}";"${mat.stageName}";"Pronto para Compra"\n`;
        });

        // Blob and Trigger Download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "lista_de_compras_obraflow.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Feedback of success
        alert("Lista de compras exportada com sucesso! O download do arquivo 'lista_de_compras_obraflow.csv' foi iniciado.");
    }
}
