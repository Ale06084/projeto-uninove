class ProductManagementSystem {
    constructor() {
        this.products = JSON.parse(localStorage.getItem('products')) || [];
        this.chart = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderProducts();
        this.updateDashboard();
        this.initChart();
    }

    setupEventListeners() {
        document.getElementById('productForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addProduct();
        });

        document.getElementById('searchInput').addEventListener('input', () => {
            this.renderProducts();
        });

        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.renderProducts();
        });

        document.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });

        window.addEventListener('click', (e) => {
            const modal = document.getElementById('editModal');
            if (e.target === modal) {
                this.closeModal();
            }
        });
    }

    addProduct() {
        const product = {
            id: Date.now(),
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            stock: parseInt(document.getElementById('productStock').value),
            salesHistory: parseInt(document.getElementById('salesHistory').value),
            seasonality: document.getElementById('seasonality').value,
            createdAt: new Date().toISOString()
        };

        this.products.push(product);
        this.saveToLocalStorage();
        this.renderProducts();
        this.updateDashboard();
        this.resetForm();
        
        this.showNotification('Produto cadastrado com sucesso!', 'success');
    }

    calculateDemandForecast(product) {

        let baseDemand = product.salesHistory * 1.2; 
        
        const seasonalityMultipliers = {
            baixa: 0.7,
            media: 1.0,
            alta: 1.5
        };
        
        const categoryMultipliers = {
            eletronicos: 1.3,
            vestuario: 1.1,
            alimenticios: 0.9,
            casa: 1.0,
            esportes: 1.2
        };

        let forecast = baseDemand * 
                      seasonalityMultipliers[product.seasonality] * 
                      categoryMultipliers[product.category];

        return Math.round(forecast);
    }

    getDemandLevel(forecast, stock) {
        const coverage = stock / forecast;
        
        if (coverage < 0.5) return { level: 'high', text: 'Alta Demanda' };
        if (coverage < 0.8) return { level: 'medium', text: 'Média Demanda' };
        return { level: 'low', text: 'Baixa Demanda' };
    }

    renderProducts() {
        const productsList = document.getElementById('productsList');
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;

        const filteredProducts = this.products.filter(product => {
            const matchesSearch = product.name.toLowerCase().includes(searchTerm);
            const matchesCategory = !categoryFilter || product.category === categoryFilter;
            return matchesSearch && matchesCategory;
        });

        if (filteredProducts.length === 0) {
            productsList.innerHTML = '<p class="no-products">Nenhum produto encontrado.</p>';
            return;
        }

        productsList.innerHTML = filteredProducts.map(product => {
            const demandForecast = this.calculateDemandForecast(product);
            const demandLevel = this.getDemandLevel(demandForecast, product.stock);
            const categoryNames = {
                eletronicos: 'Eletrônicos',
                vestuario: 'Vestuário',
                alimenticios: 'Alimentícios',
                casa: 'Casa e Decoração',
                esportes: 'Esportes'
            };

            return `
                <div class="product-item">
                    <div class="product-header">
                        <div class="product-name">${product.name}</div>
                        <div class="product-category">${categoryNames[product.category]}</div>
                    </div>
                    
                    <div class="product-details">
                        <div class="detail-item">
                            <div class="detail-label">Preço</div>
                            <div class="detail-value">R$ ${product.price.toFixed(2)}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Estoque</div>
                            <div class="detail-value">${product.stock}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Vendas (6m)</div>
                            <div class="detail-value">${product.salesHistory}</div>
                        </div>
                        <div class="detail-item">
                            <div class="detail-label">Previsão</div>
                            <div class="detail-value">${demandForecast}</div>
                        </div>
                    </div>
                    
                    <div class="demand-forecast">
                        <div class="detail-label">Nível de Demanda:</div>
                        <div class="forecast-${demandLevel.level}">${demandLevel.text}</div>
                    </div>
                    
                    <div class="product-actions">
                        <button class="btn-edit" onclick="productSystem.editProduct(${product.id})">Editar</button>
                        <button class="btn-delete" onclick="productSystem.deleteProduct(${product.id})">Excluir</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    editProduct(id) {
        const product = this.products.find(p => p.id === id);
        if (!product) return;

        const editForm = document.getElementById('editForm');
        editForm.innerHTML = `
            <div class="form-group">
                <label for="editName">Nome do Produto:</label>
                <input type="text" id="editName" value="${product.name}" required>
            </div>
            
            <div class="form-group">
                <label for="editCategory">Categoria:</label>
                <select id="editCategory" required>
                    <option value="eletronicos" ${product.category === 'eletronicos' ? 'selected' : ''}>Eletrônicos</option>
                    <option value="vestuario" ${product.category === 'vestuario' ? 'selected' : ''}>Vestuário</option>
                    <option value="alimenticios" ${product.category === 'alimenticios' ? 'selected' : ''}>Alimentícios</option>
                    <option value="casa" ${product.category === 'casa' ? 'selected' : ''}>Casa e Decoração</option>
                    <option value="esportes" ${product.category === 'esportes' ? 'selected' : ''}>Esportes</option>
                </select>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="editPrice">Preço (R$):</label>
                    <input type="number" id="editPrice" value="${product.price}" step="0.01" required>
                </div>
                
                <div class="form-group">
                    <label for="editStock">Estoque Atual:</label>
                    <input type="number" id="editStock" value="${product.stock}" required>
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="editSales">Histórico de Vendas:</label>
                    <input type="number" id="editSales" value="${product.salesHistory}" required>
                </div>
                
                <div class="form-group">
                    <label for="editSeasonality">Sazonalidade:</label>
                    <select id="editSeasonality" required>
                        <option value="baixa" ${product.seasonality === 'baixa' ? 'selected' : ''}>Baixa</option>
                        <option value="media" ${product.seasonality === 'media' ? 'selected' : ''}>Média</option>
                        <option value="alta" ${product.seasonality === 'alta' ? 'selected' : ''}>Alta</option>
                    </select>
                </div>
            </div>
            
            <button type="submit" class="btn-primary">Salvar Alterações</button>
        `;

        editForm.onsubmit = (e) => {
            e.preventDefault();
            this.saveProductEdit(id);
        };

        this.openModal();
    }

    saveProductEdit(id) {
        const productIndex = this.products.findIndex(p => p.id === id);
        if (productIndex === -1) return;

        this.products[productIndex] = {
            ...this.products[productIndex],
            name: document.getElementById('editName').value,
            category: document.getElementById('editCategory').value,
            price: parseFloat(document.getElementById('editPrice').value),
            stock: parseInt(document.getElementById('editStock').value),
            salesHistory: parseInt(document.getElementById('editSales').value),
            seasonality: document.getElementById('editSeasonality').value
        };

        this.saveToLocalStorage();
        this.renderProducts();
        this.updateDashboard();
        this.closeModal();
        
        this.showNotification('Produto atualizado com sucesso!', 'success');
    }

    deleteProduct(id) {
        if (confirm('Tem certeza que deseja excluir este produto?')) {
            this.products = this.products.filter(p => p.id !== id);
            this.saveToLocalStorage();
            this.renderProducts();
            this.updateDashboard();
            
            this.showNotification('Produto excluído com sucesso!', 'success');
        }
    }

    updateDashboard() {
        document.getElementById('totalProducts').textContent = this.products.length;
        
        const averageStock = this.products.length > 0 
            ? Math.round(this.products.reduce((sum, p) => sum + p.stock, 0) / this.products.length)
            : 0;
        document.getElementById('averageStock').textContent = averageStock;
        
        const totalDemand = this.products.reduce((sum, p) => sum + this.calculateDemandForecast(p), 0);
        document.getElementById('totalDemand').textContent = totalDemand;

        this.updateChart();
    }

    initChart() {
        const ctx = document.getElementById('demandChart').getContext('2d');
        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [{
                    label: 'Previsão de Demanda',
                    data: [],
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 1
                }, {
                    label: 'Estoque Atual',
                    data: [],
                    backgroundColor: 'rgba(118, 75, 162, 0.8)',
                    borderColor: 'rgba(118, 75, 162, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }

    updateChart() {
        if (!this.chart) return;

        const topProducts = [...this.products]
            .sort((a, b) => this.calculateDemandForecast(b) - this.calculateDemandForecast(a))
            .slice(0, 5);

        this.chart.data.labels = topProducts.map(p => p.name);
        this.chart.data.datasets[0].data = topProducts.map(p => this.calculateDemandForecast(p));
        this.chart.data.datasets[1].data = topProducts.map(p => p.stock);
        this.chart.update();
    }

    openModal() {
        document.getElementById('editModal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('editModal').style.display = 'none';
    }

    resetForm() {
        document.getElementById('productForm').reset();
    }

    saveToLocalStorage() {
        localStorage.setItem('products', JSON.stringify(this.products));
    }

    showNotification(message, type) {

        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 8px;
            color: white;
            font-weight: 600;
            z-index: 1001;
            animation: slideIn 0.3s ease;
        `;
        
        if (type === 'success') {
            notification.style.background = 'linear-gradient(135deg, #48bb78, #38a169)';
        } else {
            notification.style.background = 'linear-gradient(135deg, #f56565, #e53e3e)';
        }
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

const productSystem = new ProductManagementSystem();