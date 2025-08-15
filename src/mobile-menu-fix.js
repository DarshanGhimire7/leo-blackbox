// Mobile Menu Fix - Consolidated and optimized solution
(function() {
    'use strict';
    
    // Wait for DOM to be fully loaded
    function initMobileMenu() {
        const mobileMenu = document.getElementById('mobileMenu');
        const menuButton = document.querySelector('.mobile-menu-button');
        
        if (!mobileMenu || !menuButton) {
            console.error('Mobile menu elements not found');
            return;
        }
        
        // Ensure mobile menu is initially hidden
        mobileMenu.classList.add('hidden');
        mobileMenu.style.display = 'none';
        
        // Toggle mobile menu function
        window.toggleMobileMenu = function() {
            const isVisible = !mobileMenu.classList.contains('hidden');
            
            if (isVisible) {
                // Hide menu
                mobileMenu.classList.add('hidden');
                mobileMenu.style.display = 'none';
                document.body.style.overflow = '';
            } else {
                // Show menu
                mobileMenu.classList.remove('hidden');
                mobileMenu.style.display = 'block';
                document.body.style.overflow = 'hidden';
            }
        };
        
        // Add click event to the hamburger menu button
        menuButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            window.toggleMobileMenu();
        });
        
        // Close button in mobile menu header
        const closeButton = mobileMenu.querySelector('.mobile-menu-header button');
        if (closeButton) {
            closeButton.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                toggleMobileMenu();
            });
        }
        
        // Close menu when clicking on backdrop
        mobileMenu.addEventListener('click', function(e) {
            if (e.target === mobileMenu) {
                window.toggleMobileMenu();
            }
        });
        
        // Close menu on escape key
        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
                window.toggleMobileMenu();
            }
        });
        
        // Close menu when clicking any menu item
        const menuItems = mobileMenu.querySelectorAll('.mobile-menu-item');
        menuItems.forEach(item => {
            item.addEventListener('click', function() {
                setTimeout(() => {
                    if (!mobileMenu.classList.contains('hidden')) {
                        window.toggleMobileMenu();
                    }
                }, 150);
            });
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', function(event) {
            const mobileMenuContent = mobileMenu.querySelector('.mobile-menu-content');
            if (!mobileMenu.classList.contains('hidden') && 
                !mobileMenu.contains(event.target) && 
                !menuButton.contains(event.target)) {
                window.toggleMobileMenu();
            }
        });
        
        console.log('Mobile menu initialized successfully');
    }
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMobileMenu);
    } else {
        initMobileMenu();
    }
})();
