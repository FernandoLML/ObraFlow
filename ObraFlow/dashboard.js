// Initialize Lucide icons on load
document.addEventListener("DOMContentLoaded", () => {
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    initDashboard();
});

// Seed data
const initialMaterialsDb = [
    { id: 1, name: "Cimento CP-II", quantity: 80, unit: "Sacos", status: "pending", stageId: null },
    { id: 2, name: "Areia Lavada Média", quantity: 15, unit: "m³", status: "pending", stageId: null },
    { id: 3, name: "Tijolo Cerâmico 8 Furos", quantity: 5000, unit: "Unidades", status: "pending", stageId: null },
    { id: 4, name: "Argamassa AC-II", quantity: 45, unit: "Sacos", status: "pending", stageId: null },
    { id: 5, name: "Vergalhão CA-50 10mm", quantity: 120, unit: "Metros", status: "pending", stageId: null }
];

function initDashboard() {
    // Application State
    let materials = [];
    let stages = [
        { id: "fundacao", name: "1. Fundação", icon: "cone" },
        { id: "alvenaria", name: "2. Alvenaria", icon: "brick-wall" },
        { id: "acabamento", name: "3. Acabamento", icon: "paint-roller" }
    ];
    let selectedMaterialId = null;

    // DOM Elements
    const fileInput = document.getElementById("dashboard-file-input");
    const uploadCard = document.getElementById("upload-card");
    const scannerOverlay = document.getElementById("dashboard-scanner-overlay");
    const progressBarFill = document.getElementById("dashboard-progress-fill");
    const scanStatusText = document.getElementById("dashboard-scan-text");
    const activeFileCard = document.getElementById("active-file-card");
    const activeFileNameText = document.getElementById("active-file-name");
    const activeFileSizeText = document.getElementById("active-file-size");
    const btnClearFile = document.getElementById("btn-clear-file");
    const btnLoadSample = document.getElementById("btn-load-dashboard-sample");

    const materialsList = document.getElementById("dashboard-materials-list");
    const materialsCountBadge = document.getElementById("materials-count-badge");
    const stagesListContainer = document.getElementById("dashboard-stages-list");
    
    const btnToggleAddStage = document.getElementById("btn-toggle-add-stage");
    const addStagePanel = document.getElementById("add-stage-panel");
    const newStageInput = document.getElementById("new-stage-input");
    const btnSaveStage = document.getElementById("btn-save-stage");
    const btnCancelStage = document.getElementById("btn-cancel-stage");

    const allocatedCountText = document.getElementById("allocated-count-text");
    const btnExport = document.getElementById("btn-dashboard-export");

    // 1. Upload & Scan simulation
    fileInput.addEventListener("change", (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
            runScanSimulation(file.name, `${sizeMB} MB`);
        }
    });

    btnLoadSample.addEventListener("click", () => {
        runScanSimulation("Memorial_Residencial_Alfa.pdf", "5.4 MB");
    });

    btnClearFile.addEventListener("click", () => {
        resetState();
    });

    function runScanSimulation(fileName, fileSize) {
        uploadCard.classList.add("hidden");
        scannerOverlay.classList.remove("hidden");
        progressBarFill.style.width = "0%";

        let progress = 0;
        const interval = setInterval(() => {
            progress += 3;
            if (progress > 100) progress = 100;
            
            progressBarFill.style.width = `${progress}%`;
            
            if (progress < 25) {
                scanStatusText.textContent = "Extraindo textos do documento (OCR)...";
            } else if (progress < 60) {
                scanStatusText.textContent = "Identificando tabela de insumos e unidades...";
            } else if (progress < 85) {
                scanStatusText.textContent = "Estruturando banco de dados de materiais...";
            } else {
                scanStatusText.textContent = "Finalizando análise IA...";
            }

            if (progress >= 100) {
                clearInterval(interval);
                setTimeout(() => {
                    scannerOverlay.classList.add("hidden");
                    activeFileCard.classList.remove("hidden");
                    activeFileNameText.textContent = fileName;
                    activeFileSizeText.textContent = `${fileSize} • Extraído com Sucesso`;
                    
                    // Populate materials list with mock database copy
                    materials = JSON.parse(JSON.stringify(initialMaterialsDb));
                    
                    renderMaterials();
                    renderStages();
                    updateSummary();
                }, 400);
            }
        }, 60);
    }

    // Reset layout back to upload screen
    function resetState() {
        materials = [];
        selectedMaterialId = null;
        fileInput.value = "";
        activeFileCard.classList.add("hidden");
        uploadCard.classList.remove("hidden");
        
        renderMaterials();
        renderStages();
        updateSummary();
    }

    // 2. Render Materials List
    function renderMaterials() {
        materialsList.innerHTML = "";
        
        if (materials.length === 0) {
            materialsCountBadge.textContent = "0 itens";
            materialsList.innerHTML = `
                <div class="empty-list-state">
                    <i data-lucide="arrow-up-circle"></i>
                    <p>Faça upload de um documento ou carregue o arquivo de exemplo para extrair os materiais da obra.</p>
                </div>
            `;
            if (typeof lucide !== 'undefined') lucide.createIcons();
            return;
        }

        materialsCountBadge.textContent = `${materials.length} itens`;

        materials.forEach(mat => {
            const card = document.createElement("div");
            const isSelected = selectedMaterialId === mat.id;
            const isLinked = mat.status === "linked";
            
            card.className = `dashboard-material-card ${isSelected ? 'selected' : ''}`;
            
            // Find linked stage name
            let stageBadgeHtml = `<span class="material-badge-status pending">Pendente</span>`;
            if (isLinked) {
                const stage = stages.find(s => s.id === mat.stageId);
                const name = stage ? stage.name.replace(/^\d+\.\s*/, '') : "Vinculado";
                stageBadgeHtml = `<span class="material-badge-status linked">${name}</span>`;
            }

            card.innerHTML = `
                <div class="material-title-group">
                    <h5>${mat.name}</h5>
                    <span>${mat.quantity} ${mat.unit}</span>
                </div>
                ${stageBadgeHtml}
            `;

            card.addEventListener("click", () => {
                selectMaterial(mat.id);
            });

            materialsList.appendChild(card);
        });

        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // 3. Select Material to Link
    function selectMaterial(id) {
        // If clicked currently selected, deselect
        if (selectedMaterialId === id) {
            selectedMaterialId = null;
            document.querySelectorAll(".dashboard-stage-card").forEach(c => c.classList.remove("stage-glow-target"));
        } else {
            selectedMaterialId = id;
            // Highlight stage targets to prompt clicking
            document.querySelectorAll(".dashboard-stage-card").forEach(c => c.classList.add("stage-glow-target"));
        }
        renderMaterials();
    }

    // 4. Render Stages Cards
    function renderStages() {
        stagesListContainer.innerHTML = "";

        stages.forEach(stage => {
            const card = document.createElement("div");
            card.className = "dashboard-stage-card";
            card.setAttribute("data-id", stage.id);

            // Filter materials linked to this stage
            const linkedItems = materials.filter(m => m.stageId === stage.id);

            // Create materials HTML
            let materialsHtml = `<span class="empty-text">Nenhum insumo vinculado</span>`;
            if (linkedItems.length > 0) {
                materialsHtml = "";
                linkedItems.forEach(item => {
                    materialsHtml += `
                        <div class="stage-allocated-badge" data-mat-id="${item.id}">
                            <span>${item.name} <span class="badge-quantity">(${item.quantity} ${item.unit})</span></span>
                            <button class="btn-remove-allocation" title="Desvincular Insumo">
                                <i data-lucide="x"></i>
                            </button>
                        </div>
                    `;
                });
            }

            card.innerHTML = `
                <div class="stage-card-header">
                    <span class="stage-card-title">
                        <i data-lucide="${stage.icon || 'layers'}"></i>
                        ${stage.name}
                    </span>
                    <span class="stage-item-count-badge">${linkedItems.length}</span>
                </div>
                <div class="stage-materials-container">
                    ${materialsHtml}
                </div>
            `;

            // Click handler to allocate material to this stage
            card.addEventListener("click", (e) => {
                // Ignore if clicked on the deselect button
                if (e.target.closest(".btn-remove-allocation")) {
                    return;
                }
                
                if (selectedMaterialId !== null) {
                    allocateMaterialToStage(selectedMaterialId, stage.id);
                }
            });

            // Set remove handlers
            card.querySelectorAll(".btn-remove-allocation").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    const badge = e.target.closest(".stage-allocated-badge");
                    const matId = parseInt(badge.getAttribute("data-mat-id"));
                    removeAllocation(matId);
                });
            });

            stagesListContainer.appendChild(card);
        });

        if (typeof lucide !== 'undefined') lucide.createIcons();
    }

    // 5. Allocation Core logic
    function allocateMaterialToStage(materialId, stageId) {
        const stage = stages.find(s => s.id === stageId);
        
        materials = materials.map(mat => {
            if (mat.id === materialId) {
                return {
                    ...mat,
                    status: "linked",
                    stageId: stageId
                };
            }
            return mat;
        });

        selectedMaterialId = null;
        document.querySelectorAll(".dashboard-stage-card").forEach(c => c.classList.remove("stage-glow-target"));
        
        renderMaterials();
        renderStages();
        updateSummary();
    }

    function removeAllocation(materialId) {
        materials = materials.map(mat => {
            if (mat.id === materialId) {
                return {
                    ...mat,
                    status: "pending",
                    stageId: null
                };
            }
            return mat;
        });

        renderMaterials();
        renderStages();
        updateSummary();
    }

    // 6. Stages Adding UI & Logic
    btnToggleAddStage.addEventListener("click", () => {
        addStagePanel.classList.toggle("hidden");
        newStageInput.focus();
    });

    btnCancelStage.addEventListener("click", () => {
        addStagePanel.classList.add("hidden");
        newStageInput.value = "";
    });

    btnSaveStage.addEventListener("click", () => {
        const stageName = newStageInput.value.trim();
        if (stageName) {
            const newId = `stage_${Date.now()}`;
            const numPrefix = `${stages.length + 1}. `;
            
            stages.push({
                id: newId,
                name: numPrefix + stageName,
                icon: "layers"
            });
            
            newStageInput.value = "";
            addStagePanel.classList.add("hidden");
            
            renderStages();
            // If we are currently holding a selected material, maintain target highlight
            if (selectedMaterialId !== null) {
                document.querySelectorAll(".dashboard-stage-card").forEach(c => c.classList.add("stage-glow-target"));
            }
        }
    });

    newStageInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            btnSaveStage.click();
        }
    });

    // 7. Update bottom action bar metrics
    function updateSummary() {
        const total = materials.length;
        const linked = materials.filter(m => m.status === "linked").length;
        
        if (total === 0) {
            allocatedCountText.textContent = "Carregue um arquivo para iniciar o mapeamento.";
            btnExport.disabled = true;
        } else {
            allocatedCountText.textContent = `${linked} de ${total} insumos vinculados a etapas da obra.`;
            btnExport.disabled = linked === 0;
        }
    }

    // 8. CSV Export Logic
    btnExport.addEventListener("click", () => {
        const linkedMaterials = materials.filter(m => m.status === "linked");
        if (linkedMaterials.length === 0) return;

        // Construct CSV
        let csvContent = "\uFEFF"; // BOM for Excel
        csvContent += "Item/Insumo;Quantidade;Unidade;Etapa da Obra;Status de Compra\n";
        
        linkedMaterials.forEach(mat => {
            const stage = stages.find(s => s.id === mat.stageId);
            const stageName = stage ? stage.name : "N/A";
            csvContent += `"${mat.name}";"${mat.quantity}";"${mat.unit}";"${stageName}";"Liberado para Compras"\n`;
        });

        // Trigger file download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", "cronograma_de_compras_obraflow.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        alert("Lista de compras exportada com sucesso! O download do arquivo 'cronograma_de_compras_obraflow.csv' foi iniciado.");
    });
}
