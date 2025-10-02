document.addEventListener('DOMContentLoaded', function() {
      // Global variables
      let currentView = 'product';
      let inventoryData = [];
      let filteredData = [];

      // DOM elements
      const inventoryTableBody = document.getElementById('inventoryTableBody');
      const tableHeader = document.getElementById('tableHeader');
      const emptyState = document.getElementById('emptyState');
      const totalCount = document.getElementById('totalCount');
      const searchInput = document.getElementById('searchInput');
      const categoryFilter = document.getElementById('categoryFilter');
      const stockFilter = document.getElementById('stockFilter');
      const productViewBtn = document.getElementById('productViewBtn');
      const variantViewBtn = document.getElementById('variantViewBtn');

      // Initialize
      initInventory();

      function initInventory() {
        setupEventListeners();
        loadInventoryData();
      }

      function setupEventListeners() {
        // View toggle
        productViewBtn.addEventListener('click', () => switchView('product'));
        variantViewBtn.addEventListener('click', () => switchView('variant'));

        // Filters
        searchInput.addEventListener('input', debounce(applyFilters, 300));
        categoryFilter.addEventListener('change', applyFilters);
        stockFilter.addEventListener('change', applyFilters);

        // Sidebar toggle
        const sidebarToggle = document.getElementById('sidebarToggle');
        const sidebar = document.getElementById('sidebar');
        const sidebarOverlay = document.getElementById('sidebarOverlay');

        if (sidebarToggle) {
          sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('show');
            sidebarOverlay.classList.toggle('show');
          });
        }

        if (sidebarOverlay) {
          sidebarOverlay.addEventListener('click', () => {
            sidebar.classList.remove('show');
            sidebarOverlay.classList.remove('show');
          });
        }
      }

      function switchView(view) {
        currentView = view;
        
        // Update buttons
        productViewBtn.classList.toggle('active', view === 'product');
        variantViewBtn.classList.toggle('active', view === 'variant');
        
        // Reload data
        loadInventoryData();
      }

      async function loadInventoryData() {
        try {
            showLoading();
            
            const token = localStorage.getItem('token'); // Changed from jwt_token to token
            if (!token) {
                window.location.href = '/templates/Authenticator/login.html';
                return;
            }

            const params = new URLSearchParams({
                view: currentView,
                search: searchInput.value,
                category: categoryFilter.value,
                stock_filter: stockFilter.value
            });

            const response = await fetch(`/api/seller/inventory?${params}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error('Failed to load inventory');
            }

            const data = await response.json();
            if (data.success) {
                inventoryData = data.items || [];
                filteredData = [...inventoryData];
                displayInventory();
            } else {
                throw new Error(data.error || 'Failed to load inventory');
            }
        } catch (error) {
            console.error('Error loading inventory:', error);
            showError('Failed to load inventory data');
        }
      }

      function displayInventory() {
        updateTableHeader();
        
        if (filteredData.length === 0) {
          showEmptyState();
          return;
        }

        hideEmptyState();
        
        if (currentView === 'product') {
          displayProductView();
        } else {
          displayVariantView();
        }

        updateTotalCount();
      }

      function updateTableHeader() {
        if (currentView === 'product') {
          tableHeader.innerHTML = `
            <tr>
              <th>Product</th>
              <th>Category</th>
              <th>Variants</th>
              <th>Total Stock</th>
              <th>Price Range</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          `;
        } else {
          tableHeader.innerHTML = `
            <tr>
              <th>Product</th>
              <th>Size</th>
              <th>Color</th>
              <th>Stock</th>
              <th>Price</th>
              <th>Images</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          `;
        }
      }

      function displayProductView() {
        inventoryTableBody.innerHTML = '';
        
        filteredData.forEach(item => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>
              <div class="d-flex align-items-center">
                <img src="${item.image_url || '/static/uploads/products/placeholder.png'}" 
                     alt="${escapeHtml(item.name)}" class="rounded me-3" width="40" height="40">
                <div>
                  <div class="fw-bold">${escapeHtml(item.name)}</div>
                  <small class="text-muted">Added ${formatDate(item.created_at)}</small>
                </div>
              </div>
            </td>
            <td>${item.category || 'Uncategorized'}</td>
            <td>
              <div class="d-flex flex-wrap gap-1">
                ${item.sizes.slice(0, 3).map(size => 
                  `<span class="variant-badge">${size}</span>`
                ).join('')}
                ${item.sizes.length > 3 ? `<span class="text-muted">+${item.sizes.length - 3} more</span>` : ''}
              </div>
              <small class="text-muted">${item.variant_count} variant${item.variant_count !== 1 ? 's' : ''}</small>
            </td>
            <td>
              <span class="fw-bold ${getStockColorClass(item.total_stock)}">
                ${item.total_stock}
              </span>
            </td>
            <td>${item.price_range}</td>
            <td><span class="status-badge ${item.status_class}">${item.status}</span></td>
            <td>
              <div class="btn-group btn-group-sm">
                <button type="button" class="btn btn-outline-primary" onclick="viewVariants('${item.id}')" 
                        title="View Variants">
                  <i class="fas fa-eye"></i>
                </button>
                <button type="button" class="btn btn-outline-secondary" onclick="editProduct('${item.id}')" 
                        title="Edit Product">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="btn btn-outline-danger" onclick="deleteProduct('${item.id}')" 
                        title="Delete Product">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </td>
          `;
          inventoryTableBody.appendChild(row);
        });
      }

      function displayVariantView() {
        inventoryTableBody.innerHTML = '';
        
        filteredData.forEach(item => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>
              <div class="d-flex align-items-center">
                <img src="${item.image_url || '/static/uploads/products/placeholder.png'}" 
                     alt="${escapeHtml(item.product_name)}" class="rounded me-3" width="40" height="40">
                <div>
                  <div class="fw-bold">${escapeHtml(item.product_name)}</div>
                  <small class="text-muted">${item.category}</small>
                </div>
              </div>
            </td>
            <td><span class="variant-badge">${item.size}</span></td>
            <td>
              <div class="d-flex align-items-center">
                <div class="color-swatch" style="background-color: ${item.color}"></div>
                ${item.color_name || item.color}
              </div>
            </td>
            <td>
              <span class="fw-bold ${getStockColorClass(item.stock)}">
                ${item.stock}
              </span>
            </td>
            <td>${item.price.toFixed(2)}</td>
            <td>
              <span class="badge ${item.image_count > 0 ? 'bg-success' : 'bg-secondary'}">
                ${item.image_count} image${item.image_count !== 1 ? 's' : ''}
              </span>
            </td>
            <td><span class="status-badge ${item.status_class}">${item.status}</span></td>
            <td>
              <div class="btn-group btn-group-sm">
                <button type="button" class="btn btn-outline-primary" onclick="editVariant('${item.variant_id}')" 
                        title="Edit Variant">
                  <i class="fas fa-edit"></i>
                </button>
                <button type="button" class="btn btn-outline-danger" onclick="deleteVariant('${item.variant_id}')" 
                        title="Delete Variant">
                  <i class="fas fa-trash"></i>
                </button>
              </div>
            </td>
          `;
          inventoryTableBody.appendChild(row);
        });
      }

      function applyFilters() {
        const searchTerm = searchInput.value.toLowerCase();
        const categoryValue = categoryFilter.value;
        const stockValue = stockFilter.value;

        filteredData = inventoryData.filter(item => {
          // Search filter
          const searchField = currentView === 'product' ? item.name : item.product_name;
          if (searchTerm && !searchField.toLowerCase().includes(searchTerm)) {
            return false;
          }

          // Category filter
          if (categoryValue && item.category !== categoryValue) {
            return false;
          }

          // Stock filter
          const stock = currentView === 'product' ? item.total_stock : item.stock;
          if (stockValue === 'low' && stock > 10) return false;
          if (stockValue === 'out' && stock > 0) return false;
          if (stockValue === 'in' && stock === 0) return false;

          return true;
        });

        displayInventory();
      }

      function showEmptyState() {
        emptyState.style.display = 'block';
        inventoryTableBody.style.display = 'none';
        
        const message = currentView === 'product' 
          ? 'You haven\'t added any products yet. <a href="add_product.html">Add your first product</a> to get started.'
          : 'No variants found matching your criteria.';
        
        document.getElementById('emptyMessage').innerHTML = message;
      }

      function hideEmptyState() {
        emptyState.style.display = 'none';
        inventoryTableBody.style.display = 'table-row-group';
      }

      function updateTotalCount() {
        const itemType = currentView === 'product' ? 'product' : 'variant';
        const suffix = filteredData.length === 1 ? itemType : `${itemType}s`;
        totalCount.textContent = `${filteredData.length} ${suffix}`;
      }

      function showLoading() {
        inventoryTableBody.innerHTML = `
          <tr>
            <td colspan="8" class="text-center py-4">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading...</span>
              </div>
            </td>
          </tr>
        `;
      }

      function showError(message) {
        inventoryTableBody.innerHTML = `
          <tr>
            <td colspan="8" class="text-center py-4 text-danger">
              <i class="fas fa-exclamation-triangle me-2"></i>${message}
            </td>
          </tr>
        `;
      }

      // Global functions
      window.viewVariants = async function(productId) {
        // Implementation for viewing variants in modal
        const modal = new bootstrap.Modal(document.getElementById('variantModal'));
        modal.show();
      };

      window.editProduct = function(productId) {
        showToast('Edit product functionality coming soon!', 'info');
      };

      window.editVariant = async function(variantId) {
        // Implementation for editing variant
        const variant = filteredData.find(item => item.variant_id == variantId);
        if (!variant) return;

        document.getElementById('editVariantId').value = variantId;
        document.getElementById('editStock').value = variant.stock;
        document.getElementById('editPrice').value = variant.price;

        const modal = new bootstrap.Modal(document.getElementById('editVariantModal'));
        modal.show();
      };

      window.saveVariantChanges = async function() {
        // Implementation for saving variant changes
        showToast('Save variant changes functionality coming soon!', 'info');
      };

      window.deleteProduct = function(productId) {
        if (confirm('Are you sure you want to delete this product and all its variants?')) {
          showToast('Delete product functionality coming soon!', 'warning');
        }
      };

      window.deleteVariant = function(variantId) {
        if (confirm('Are you sure you want to delete this variant?')) {
          showToast('Delete variant functionality coming soon!', 'warning');
        }
      };

      // Utility functions
      function getStockColorClass(stock) {
        if (stock === 0) return 'text-danger';
        if (stock <= 10) return 'text-warning';
        return 'text-success';
      }

      function escapeHtml(text) {
        const map = {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
      }

      function formatDate(dateString) {
        if (!dateString) return 'Unknown';
        return new Date(dateString).toLocaleDateString();
      }

      function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
          const later = () => {
            clearTimeout(timeout);
            func(...args);
          };
          clearTimeout(timeout);
          timeout = setTimeout(later, wait);
        };
      }

      function showToast(message, type = 'info') {
        // Simple toast implementation
        const toast = document.createElement('div');
        toast.className = `alert alert-${type} position-fixed`;
        toast.style.cssText = 'top: 20px; right: 20px; z-index: 9999; max-width: 300px;';
        toast.innerHTML = `
          ${message}
          <button type="button" class="btn-close ms-2" onclick="this.parentElement.remove()"></button>
        `;
        document.body.appendChild(toast);
        
        setTimeout(() => toast.remove(), 5000);
      }
    });