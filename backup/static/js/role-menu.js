// role-menu.js
// Replace Become links with role dashboards AND hide the other Become link
(function () {
  document.addEventListener('DOMContentLoaded', function () {
    let user = null;
    const userInfo = localStorage.getItem('user_info');
    const loggedInUser = localStorage.getItem('loggedInUser');

    try {
      if (userInfo) user = JSON.parse(userInfo);
      else if (loggedInUser) user = JSON.parse(loggedInUser);
    } catch (e) {
      if (loggedInUser && typeof loggedInUser === 'string' && loggedInUser.includes('@')) {
        user = { email: loggedInUser, role: 'buyer' };
      }
    }

    if (!user || !user.role) return;

    function swapLink(oldHref, newHref, newText) {
      document.querySelectorAll(`a[href="${oldHref}"]`).forEach((a) => {
        a.href = newHref;
        a.textContent = newText;
      });
    }

    function removeLink(href) {
      document.querySelectorAll(`a[href="${href}"]`).forEach((a) => {
        const li = a.closest('li');
        if (li && li.parentElement) li.parentElement.removeChild(li);
        else if (a.parentElement) a.parentElement.removeChild(a);
      });
    }

    if (user.role === 'seller') {
      swapLink('become-seller.html', 'sellerdashboard.html', 'Seller Dashboard');
      removeLink('become-rider.html');
    } else if (user.role === 'rider') {
      swapLink('become-rider.html', 'rider-dashboard.html', 'Rider Dashboard');
      removeLink('become-seller.html');
    }
  });
})();

function updateRoleMenu() {
    const userInfo = JSON.parse(localStorage.getItem('user_info') || '{}');
    const roleDropdownMenu = document.getElementById('roleDropdownMenu');
    
    if (!roleDropdownMenu) return;

    if (userInfo && userInfo.role === 'seller') {
        roleDropdownMenu.innerHTML = `
            <li><a class="dropdown-item" href="/templates/SellerDashboard/sellerdashboard.html">
                <i class="fas fa-store me-2"></i>Seller Dashboard</a>
            </li>`;
    } else if (userInfo && userInfo.role === 'rider') {
        roleDropdownMenu.innerHTML = `
            <li><a class="dropdown-item" href="/templates/RiderDashboard/rider-dashboard.html">
                <i class="fas fa-bicycle me-2"></i>Rider Dashboard</a>
            </li>`;
    } else {
        roleDropdownMenu.innerHTML = `
            <li><a class="dropdown-item" href="/templates/Public/become-seller.html">
                <i class="fas fa-user-plus me-2"></i>Become a Seller</a></li>
            <li><a class="dropdown-item" href="/templates/Public/become-rider.html">
                <i class="fas fa-motorcycle me-2"></i>Become a Rider</a></li>`;
    }
}

// Call this when page loads
document.addEventListener('DOMContentLoaded', function() {
    updateRoleMenu();
});
