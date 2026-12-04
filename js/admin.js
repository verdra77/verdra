/**
 * ระบบหลังบ้าน Admin Panel สำหรับจัดการรายชื่อสมาชิกผ่าน Supabase Auth + RLS
 */
(function () {
    const app = window.VerdraApp;
    let client = null;
    let allMembers = [];
    let allClans = [];
    let allCategories = [];
    let clansTableReady = true;
    let categoriesTableReady = true;
    let pendingDeleteMember = null;
    let pendingDeleteClan = null;
    let pendingDeleteCategory = null;
    let clanKeyManuallyEdited = false;
    let selectedClan = 'all';
    let selectedCategory = 'all';
    let toastTimer = null;
    const PAGE_SIZE = 20;
    let currentView = 'grid';
    let currentPage = 1;

    const el = {
        configWarning: document.getElementById('configWarning'),
        loginView: document.getElementById('loginView'),
        loginSuccessView: document.getElementById('loginSuccessView'),
        successCheckWrap: document.getElementById('successCheckWrap'),
        loginSuccessText: document.getElementById('loginSuccessText'),
        loginProgressFill: document.getElementById('loginProgressFill'),
        dashboardView: document.getElementById('dashboardView'),
        adminEmailBadge: document.getElementById('adminEmailBadge'),
        logoutBtn: document.getElementById('logoutBtn'),
        loginForm: document.getElementById('loginForm'),
        loginEmail: document.getElementById('loginEmail'),
        loginPassword: document.getElementById('loginPassword'),
        togglePasswordBtn: document.getElementById('togglePasswordBtn'),
        loginError: document.getElementById('loginError'),
        loginSubmitBtn: document.getElementById('loginSubmitBtn'),
        clanSidebarList: document.getElementById('clanSidebarList'),
        categorySidebarList: document.getElementById('categorySidebarList'),
        workspaceTitle: document.getElementById('workspaceTitle'),
        workspaceCount: document.getElementById('workspaceCount'),
        adminSearchInput: document.getElementById('adminSearchInput'),
        addMemberBtn: document.getElementById('addMemberBtn'),
        manageClansBtn: document.getElementById('manageClansBtn'),
        manageCategoriesBtn: document.getElementById('manageCategoriesBtn'),
        viewGridBtn: document.getElementById('viewGridBtn'),
        viewTableBtn: document.getElementById('viewTableBtn'),
        exportJsonBtn: document.getElementById('exportJsonBtn'),
        exportCsvBtn: document.getElementById('exportCsvBtn'),
        membersCardRoot: document.getElementById('membersCardRoot'),
        tableWrap: document.getElementById('tableWrap'),
        membersTableBody: document.getElementById('membersTableBody'),
        tableEmptyState: document.getElementById('tableEmptyState'),
        paginationBar: document.getElementById('paginationBar'),
        memberModal: document.getElementById('memberModal'),
        modalTitle: document.getElementById('modalTitle'),
        memberForm: document.getElementById('memberForm'),
        memberId: document.getElementById('memberId'),
        memberClansChecklist: document.getElementById('memberClansChecklist'),
        memberCategory: document.getElementById('memberCategory'),
        memberRoleLabel: document.getElementById('memberRoleLabel'),
        memberName: document.getElementById('memberName'),
        memberSortOrder: document.getElementById('memberSortOrder'),
        memberAvatarUrl: document.getElementById('memberAvatarUrl'),
        memberFacebookUrl: document.getElementById('memberFacebookUrl'),
        useDefaultAvatarBtn: document.getElementById('useDefaultAvatarBtn'),
        previewAvatar: document.getElementById('previewAvatar'),
        previewName: document.getElementById('previewName'),
        previewRole: document.getElementById('previewRole'),
        closeModalBtn: document.getElementById('closeModalBtn'),
        cancelModalBtn: document.getElementById('cancelModalBtn'),
        saveMemberBtn: document.getElementById('saveMemberBtn'),
        deleteModal: document.getElementById('deleteModal'),
        deleteConfirmText: document.getElementById('deleteConfirmText'),
        closeDeleteModalBtn: document.getElementById('closeDeleteModalBtn'),
        cancelDeleteBtn: document.getElementById('cancelDeleteBtn'),
        confirmDeleteBtn: document.getElementById('confirmDeleteBtn'),
        categoryModal: document.getElementById('categoryModal'),
        closeCategoryModalBtn: document.getElementById('closeCategoryModalBtn'),
        doneCategoryModalBtn: document.getElementById('doneCategoryModalBtn'),
        categorySetupNotice: document.getElementById('categorySetupNotice'),
        addCategoryForm: document.getElementById('addCategoryForm'),
        newCategoryName: document.getElementById('newCategoryName'),
        newCategoryOrder: document.getElementById('newCategoryOrder'),
        addCategorySubmitBtn: document.getElementById('addCategorySubmitBtn'),
        categoryManageList: document.getElementById('categoryManageList'),
        deleteCategoryModal: document.getElementById('deleteCategoryModal'),
        closeDeleteCategoryModalBtn: document.getElementById('closeDeleteCategoryModalBtn'),
        deleteCategoryDesc: document.getElementById('deleteCategoryDesc'),
        deleteCategoryMemberOptions: document.getElementById('deleteCategoryMemberOptions'),
        deleteCategoryMoveTarget: document.getElementById('deleteCategoryMoveTarget'),
        cancelDeleteCategoryBtn: document.getElementById('cancelDeleteCategoryBtn'),
        confirmDeleteCategoryBtn: document.getElementById('confirmDeleteCategoryBtn'),
        clanModal: document.getElementById('clanModal'),
        closeClanModalBtn: document.getElementById('closeClanModalBtn'),
        doneClanModalBtn: document.getElementById('doneClanModalBtn'),
        clanSetupNotice: document.getElementById('clanSetupNotice'),
        addClanForm: document.getElementById('addClanForm'),
        newClanLabel: document.getElementById('newClanLabel'),
        newClanKey: document.getElementById('newClanKey'),
        newClanAvatar: document.getElementById('newClanAvatar'),
        newClanOrder: document.getElementById('newClanOrder'),
        newClanShowOnHome: document.getElementById('newClanShowOnHome'),
        addClanSubmitBtn: document.getElementById('addClanSubmitBtn'),
        clanManageList: document.getElementById('clanManageList'),
        deleteClanModal: document.getElementById('deleteClanModal'),
        closeDeleteClanModalBtn: document.getElementById('closeDeleteClanModalBtn'),
        deleteClanDesc: document.getElementById('deleteClanDesc'),
        deleteClanMemberOptions: document.getElementById('deleteClanMemberOptions'),
        deleteClanMoveTarget: document.getElementById('deleteClanMoveTarget'),
        cancelDeleteClanBtn: document.getElementById('cancelDeleteClanBtn'),
        confirmDeleteClanBtn: document.getElementById('confirmDeleteClanBtn'),
        editCategoryModal: document.getElementById('editCategoryModal'),
        closeEditCategoryModalBtn: document.getElementById('closeEditCategoryModalBtn'),
        cancelEditCategoryBtn: document.getElementById('cancelEditCategoryBtn'),
        editCategoryForm: document.getElementById('editCategoryForm'),
        editCategoryId: document.getElementById('editCategoryId'),
        editCategoryOldName: document.getElementById('editCategoryOldName'),
        editCategoryName: document.getElementById('editCategoryName'),
        editCategoryOrder: document.getElementById('editCategoryOrder'),
        saveEditCategoryBtn: document.getElementById('saveEditCategoryBtn'),
        editClanModal: document.getElementById('editClanModal'),
        closeEditClanModalBtn: document.getElementById('closeEditClanModalBtn'),
        cancelEditClanBtn: document.getElementById('cancelEditClanBtn'),
        editClanForm: document.getElementById('editClanForm'),
        editClanId: document.getElementById('editClanId'),
        editClanLabel: document.getElementById('editClanLabel'),
        editClanOrder: document.getElementById('editClanOrder'),
        editClanAvatar: document.getElementById('editClanAvatar'),
        editClanShowOnHome: document.getElementById('editClanShowOnHome'),
        saveEditClanBtn: document.getElementById('saveEditClanBtn'),
        toast: document.getElementById('toast')
    };

    function showToast(message, type = 'success') {
        const iconClass = type === 'error' ? 'fa-circle-exclamation' : 'fa-circle-check';
        el.toast.innerHTML = `<i class="fa-solid ${iconClass}"></i><span></span>`;
        el.toast.querySelector('span').textContent = message;
        el.toast.className = `toast ${type}`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.toast.classList.add('hidden');
        }, 3400);
    }

    function showLoginError(message) {
        if (!message) {
            el.loginError.classList.add('hidden');
            el.loginError.textContent = '';
            return;
        }
        el.loginError.textContent = message;
        el.loginError.classList.remove('hidden');
    }

    function formatAdminDisplay(email) {
        if (!email) return 'Admin';
        return email.endsWith('@verdra.xyz') ? email.slice(0, -'@verdra.xyz'.length) : email;
    }

    function normalizeLoginEmail(rawInput) {
        const value = (rawInput || '').trim().toLowerCase();
        if (!value) return '';
        if (value.includes('@')) return value;
        if (!/^[a-z0-9._-]+$/.test(value)) {
            throw new Error('ชื่อผู้ใช้ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข จุด (.) ขีดล่าง (_) และขีดกลาง (-)');
        }
        return `${value}@verdra.xyz`;
    }

    function setAuthenticatedUI(user) {
        if (user) {
            el.loginView.classList.add('hidden');
            el.dashboardView.classList.remove('hidden');
            el.adminEmailBadge.textContent = formatAdminDisplay(user.email);
            el.adminEmailBadge.classList.remove('hidden');
            el.logoutBtn.classList.remove('hidden');
        } else {
            el.dashboardView.classList.add('hidden');
            el.loginView.classList.remove('hidden');
            el.adminEmailBadge.classList.add('hidden');
            el.logoutBtn.classList.add('hidden');
        }
    }

    async function verifyAdminAccess(user) {
        if (!user) return false;
        const { data, error } = await client
            .from('admin_users')
            .select('user_id')
            .eq('user_id', user.id)
            .maybeSingle();

        if (error) {
            console.error('Admin check error:', error);
            return false;
        }
        return Boolean(data);
    }

    const CLAN_ICONS = {
        cloudcus: 'fa-cloud',
        verdra: 'fa-crown',
        soyvegan: 'fa-leaf',
        stepup: 'fa-bolt'
    };

    function getClanMeta(clanKey) {
        const found = allClans.find(c => c.key === clanKey);
        if (found) {
            return {
                key: found.key,
                label: found.label,
                defaultAvatar: found.default_avatar || app.DEFAULT_VERDRA_AVATAR
            };
        }
        if (app.CLANS[clanKey]) {
            return app.CLANS[clanKey];
        }
        return {
            key: clanKey,
            label: clanKey || '-',
            defaultAvatar: app.DEFAULT_VERDRA_AVATAR
        };
    }

    async function loadClans() {
        const { data, error } = await client
            .from('clans')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) {
            clansTableReady = false;
            allClans = Object.values(app.CLANS).map((c, idx) => ({
                id: null,
                key: c.key,
                label: c.label,
                default_avatar: c.defaultAvatar,
                page_href: c.page,
                show_on_home: c.key !== 'stepup',
                sort_order: idx + 1
            }));
        } else {
            clansTableReady = true;
            allClans = data || [];
        }
        el.clanSetupNotice.classList.toggle('hidden', clansTableReady);
        populateClanSelects();
    }

    function getMemberClans(member) {
        if (Array.isArray(member.clans) && member.clans.length > 0) {
            return member.clans;
        }
        if (member.clan) {
            return [member.clan];
        }
        return [];
    }

    function getSelectedMemberClans() {
        return Array.from(el.memberClansChecklist.querySelectorAll('input[type="checkbox"]:checked'))
            .map(cb => cb.value);
    }

    function renderClanChecklist(selectedKeys = []) {
        el.memberClansChecklist.innerHTML = '';
        allClans.forEach(clan => {
            const label = document.createElement('label');
            label.className = 'clan-check-chip';

            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = clan.key;
            cb.checked = selectedKeys.includes(clan.key);
            cb.addEventListener('change', updatePreview);

            const text = document.createElement('span');
            text.textContent = clan.label;

            label.appendChild(cb);
            label.appendChild(text);
            el.memberClansChecklist.appendChild(label);
        });
    }

    function populateClanSelects() {
        const clanKeys = allClans.map(c => c.key);
        if (selectedClan !== 'all' && !clanKeys.includes(selectedClan)) {
            selectedClan = 'all';
        }
        if (!el.memberModal.classList.contains('hidden')) {
            renderClanChecklist(getSelectedMemberClans());
        }
    }

    async function loadCategories() {
        const { data, error } = await client
            .from('categories')
            .select('*')
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) {
            categoriesTableReady = false;
            allCategories = app.CATEGORY_ORDER.map((name, idx) => ({
                id: null,
                name,
                sort_order: idx + 1
            }));
        } else {
            categoriesTableReady = true;
            allCategories = data || [];
        }
        el.categorySetupNotice.classList.toggle('hidden', categoriesTableReady);
        populateCategorySelects();
    }

    function getCategoryNames() {
        const names = allCategories.map(c => c.name);
        allMembers.forEach(m => {
            const cat = (m.category || '').trim();
            if (cat && !names.includes(cat)) {
                names.push(cat);
            }
        });
        return names;
    }

    function populateCategorySelects() {
        const names = getCategoryNames();
        if (selectedCategory !== 'all' && !names.includes(selectedCategory)) {
            selectedCategory = 'all';
        }

        const prevMemberCat = el.memberCategory.value;
        el.memberCategory.innerHTML = '';
        names.forEach(name => {
            const opt = document.createElement('option');
            opt.value = name;
            opt.textContent = name;
            el.memberCategory.appendChild(opt);
        });
        if (prevMemberCat && names.includes(prevMemberCat)) {
            el.memberCategory.value = prevMemberCat;
        }
    }

    async function loadMembers() {
        await Promise.all([loadClans(), loadCategories()]);
        const { data, error } = await client
            .from('members')
            .select('*')
            .order('clan', { ascending: true })
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) {
            showToast('โหลดข้อมูลสมาชิกไม่สำเร็จ: ' + error.message, 'error');
            return;
        }
        allMembers = data || [];
        populateClanSelects();
        populateCategorySelects();
        renderSidebar();
        renderMembersView();
        if (!el.categoryModal.classList.contains('hidden')) {
            renderCategoryManageList();
        }
        if (!el.clanModal.classList.contains('hidden')) {
            renderClanManageList();
        }
    }

    function createSidebarItem({ label, count, icon, active, onClick }) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sidebar-nav-item ${active ? 'active' : ''}`;

        const left = document.createElement('span');
        left.className = 'sidebar-nav-left';
        if (icon) {
            const iconEl = document.createElement('i');
            iconEl.className = `fa-solid ${icon}`;
            left.appendChild(iconEl);
        }
        const labelEl = document.createElement('span');
        labelEl.className = 'sidebar-nav-label';
        labelEl.textContent = label;
        left.appendChild(labelEl);

        const countEl = document.createElement('span');
        countEl.className = 'sidebar-nav-count';
        countEl.textContent = String(count);

        btn.appendChild(left);
        btn.appendChild(countEl);
        btn.addEventListener('click', onClick);
        return btn;
    }

    function renderSidebar() {
        const clanCounts = {};
        allMembers.forEach(m => {
            getMemberClans(m).forEach(ck => {
                clanCounts[ck] = (clanCounts[ck] || 0) + 1;
            });
        });

        el.clanSidebarList.innerHTML = '';
        el.clanSidebarList.appendChild(createSidebarItem({
            label: 'ทั้งหมด',
            count: allMembers.length,
            icon: 'fa-users',
            active: selectedClan === 'all',
            onClick: () => {
                selectedClan = 'all';
                currentPage = 1;
                renderSidebar();
                renderMembersView();
            }
        }));

        allClans.forEach(clan => {
            el.clanSidebarList.appendChild(createSidebarItem({
                label: clan.label,
                count: clanCounts[clan.key] || 0,
                icon: CLAN_ICONS[clan.key] || 'fa-shield-halved',
                active: selectedClan === clan.key,
                onClick: () => {
                    selectedClan = clan.key;
                    currentPage = 1;
                    renderSidebar();
                    renderMembersView();
                }
            }));
        });

        const clanScopedMembers = selectedClan === 'all'
            ? allMembers
            : allMembers.filter(m => getMemberClans(m).includes(selectedClan));
        const catCounts = {};
        clanScopedMembers.forEach(m => {
            catCounts[m.category] = (catCounts[m.category] || 0) + 1;
        });

        el.categorySidebarList.innerHTML = '';
        el.categorySidebarList.appendChild(createSidebarItem({
            label: 'ทุกหมวดหมู่',
            count: clanScopedMembers.length,
            icon: '',
            active: selectedCategory === 'all',
            onClick: () => {
                selectedCategory = 'all';
                currentPage = 1;
                renderSidebar();
                renderMembersView();
            }
        }));

        getCategoryNames().forEach(catName => {
            el.categorySidebarList.appendChild(createSidebarItem({
                label: catName,
                count: catCounts[catName] || 0,
                icon: '',
                active: selectedCategory === catName,
                onClick: () => {
                    selectedCategory = catName;
                    currentPage = 1;
                    renderSidebar();
                    renderMembersView();
                }
            }));
        });
    }

    function getFilteredMembers() {
        const clan = selectedClan;
        const category = selectedCategory;
        const query = el.adminSearchInput.value.trim().toLowerCase();

        return allMembers.filter(m => {
            if (clan !== 'all' && !getMemberClans(m).includes(clan)) return false;
            if (category !== 'all' && m.category !== category) return false;
            if (query) {
                const hay = `${m.name} ${m.role_label} ${m.category} ${m.facebook_url || ''}`.toLowerCase();
                if (!hay.includes(query)) return false;
            }
            return true;
        });
    }

    function groupByCategory(list) {
        const map = new Map();
        list.forEach(m => {
            const cat = (m.category || 'MEMBERS').trim();
            if (!map.has(cat)) map.set(cat, []);
            map.get(cat).push(m);
        });
        const ordered = [];
        getCategoryNames().forEach(cat => {
            if (map.has(cat)) {
                ordered.push([cat, map.get(cat)]);
                map.delete(cat);
            }
        });
        map.forEach((items, cat) => ordered.push([cat, items]));
        return ordered;
    }

    function renderCardGrid(list) {
        el.membersCardRoot.innerHTML = '';
        const showClanPill = selectedClan === 'all';
        const groups = groupByCategory(list);

        groups.forEach(([category, items]) => {
            const section = document.createElement('section');
            section.className = 'admin-cat-section';

            const header = document.createElement('div');
            header.className = 'admin-cat-header';

            const title = document.createElement('h3');
            title.className = 'admin-cat-title';
            title.textContent = category;

            const count = document.createElement('span');
            count.className = 'admin-cat-count';
            count.textContent = `${items.length} คน`;

            header.appendChild(title);
            header.appendChild(count);
            section.appendChild(header);

            const grid = document.createElement('div');
            grid.className = 'admin-member-grid';

            items.forEach(member => {
                const memberClanKeys = getMemberClans(member);
                const clanMeta = getClanMeta(memberClanKeys[0] || member.clan);
                const card = document.createElement('div');
                card.className = 'admin-member-card';

                const top = document.createElement('div');
                top.className = 'admin-card-top';

                const img = document.createElement('img');
                img.className = 'admin-card-avatar';
                img.src = app.sanitizeUrl(member.avatar_url) || clanMeta.defaultAvatar;
                img.alt = member.name;
                img.loading = 'lazy';
                img.onerror = () => { img.src = clanMeta.defaultAvatar; };

                const meta = document.createElement('div');
                meta.className = 'admin-card-meta';

                const nameEl = document.createElement('div');
                nameEl.className = 'admin-card-name';
                nameEl.textContent = member.name;

                const badges = document.createElement('div');
                badges.className = 'admin-card-badges';

                const roleBadge = document.createElement('span');
                const roleKey = app.ROLES[member.role_key] ? member.role_key : 'member';
                roleBadge.className = `role-badge ${roleKey}`;
                roleBadge.textContent = member.role_label;
                badges.appendChild(roleBadge);

                if (showClanPill) {
                    memberClanKeys.forEach(ck => {
                        const cMeta = getClanMeta(ck);
                        const clanPill = document.createElement('span');
                        clanPill.className = `clan-pill clan-${cMeta.key || 'default'}`;
                        clanPill.textContent = cMeta.label;
                        badges.appendChild(clanPill);
                    });
                }

                const orderTag = document.createElement('span');
                orderTag.className = 'admin-order-tag';
                orderTag.textContent = `#${member.sort_order ?? 0}`;
                badges.appendChild(orderTag);

                meta.appendChild(nameEl);
                meta.appendChild(badges);
                top.appendChild(img);
                top.appendChild(meta);

                const actions = document.createElement('div');
                actions.className = 'admin-card-actions';

                const safeFb = app.sanitizeUrl(member.facebook_url);
                if (safeFb) {
                    const fbLink = document.createElement('a');
                    fbLink.href = safeFb;
                    fbLink.target = '_blank';
                    fbLink.rel = 'noopener noreferrer';
                    fbLink.className = 'btn-card-fb';
                    fbLink.innerHTML = '<i class="fa-brands fa-facebook"></i> Facebook';
                    actions.appendChild(fbLink);
                } else {
                    const noFb = document.createElement('span');
                    noFb.className = 'fb-empty-label';
                    noFb.textContent = 'ไม่มีลิงก์ FB';
                    actions.appendChild(noFb);
                }

                const btns = document.createElement('div');
                btns.className = 'admin-card-btns';

                const editBtn = document.createElement('button');
                editBtn.type = 'button';
                editBtn.className = 'btn btn-sm';
                editBtn.innerHTML = '<i class="fa-solid fa-pen"></i> แก้ไข';
                editBtn.addEventListener('click', () => openMemberModal(member));

                const delBtn = document.createElement('button');
                delBtn.type = 'button';
                delBtn.className = 'btn btn-sm btn-card-del';
                delBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';
                delBtn.title = 'ลบสมาชิก';
                delBtn.addEventListener('click', () => openDeleteModal(member));

                btns.appendChild(editBtn);
                btns.appendChild(delBtn);
                actions.appendChild(btns);

                card.appendChild(top);
                card.appendChild(actions);
                grid.appendChild(card);
            });

            section.appendChild(grid);
            el.membersCardRoot.appendChild(section);
        });
    }

    function sortMembersForDisplay(list) {
        const orderNames = getCategoryNames();
        const catRank = new Map(orderNames.map((name, idx) => [name, idx]));
        return [...list].sort((a, b) => {
            const rankA = catRank.has(a.category) ? catRank.get(a.category) : 9999;
            const rankB = catRank.has(b.category) ? catRank.get(b.category) : 9999;
            if (rankA !== rankB) return rankA - rankB;
            const sortDiff = (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0);
            if (sortDiff !== 0) return sortDiff;
            return String(a.created_at || '').localeCompare(String(b.created_at || ''));
        });
    }

    function getPageNumbers(page, totalPages) {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const pages = [1];
        if (page > 3) pages.push('...');
        const start = Math.max(2, page - 1);
        const end = Math.min(totalPages - 1, page + 1);
        for (let i = start; i <= end; i++) pages.push(i);
        if (page < totalPages - 2) pages.push('...');
        pages.push(totalPages);
        return pages;
    }

    function renderPagination(totalItems, totalPages, startIdx, endIdx) {
        el.paginationBar.innerHTML = '';
        if (totalItems <= PAGE_SIZE) {
            el.paginationBar.classList.add('hidden');
            return;
        }
        el.paginationBar.classList.remove('hidden');

        const info = document.createElement('div');
        info.className = 'pagination-info';
        info.textContent = `แสดง ${startIdx + 1}–${endIdx} จากทั้งหมด ${totalItems} คน (หน้า ${currentPage}/${totalPages})`;

        const controls = document.createElement('div');
        controls.className = 'pagination-controls';

        const goToPage = (page) => {
            currentPage = page;
            renderMembersView();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'page-btn';
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left"></i> ก่อนหน้า';
        prevBtn.disabled = currentPage <= 1;
        prevBtn.addEventListener('click', () => goToPage(currentPage - 1));
        controls.appendChild(prevBtn);

        getPageNumbers(currentPage, totalPages).forEach(item => {
            if (item === '...') {
                const dots = document.createElement('span');
                dots.className = 'page-ellipsis';
                dots.textContent = '...';
                controls.appendChild(dots);
                return;
            }
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `page-btn ${item === currentPage ? 'active' : ''}`;
            btn.textContent = String(item);
            btn.addEventListener('click', () => goToPage(item));
            controls.appendChild(btn);
        });

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'page-btn';
        nextBtn.innerHTML = 'ถัดไป <i class="fa-solid fa-chevron-right"></i>';
        nextBtn.disabled = currentPage >= totalPages;
        nextBtn.addEventListener('click', () => goToPage(currentPage + 1));
        controls.appendChild(nextBtn);

        el.paginationBar.appendChild(info);
        el.paginationBar.appendChild(controls);
    }

    function renderMembersView() {
        const list = sortMembersForDisplay(getFilteredMembers());
        const clanTitle = selectedClan === 'all' ? 'สมาชิกทั้งหมด' : getClanMeta(selectedClan).label;
        el.workspaceTitle.textContent = selectedCategory === 'all'
            ? clanTitle
            : `${clanTitle} • ${selectedCategory}`;
        el.workspaceCount.textContent = `${list.length} คน`;

        if (list.length === 0) {
            el.membersCardRoot.innerHTML = '';
            el.membersTableBody.innerHTML = '';
            el.membersCardRoot.classList.add('hidden');
            el.tableWrap.classList.add('hidden');
            el.paginationBar.classList.add('hidden');
            el.tableEmptyState.classList.remove('hidden');
            return;
        }
        el.tableEmptyState.classList.add('hidden');

        const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const startIdx = (currentPage - 1) * PAGE_SIZE;
        const endIdx = Math.min(startIdx + PAGE_SIZE, list.length);
        const pagedList = list.slice(startIdx, endIdx);

        if (currentView === 'table') {
            el.membersCardRoot.classList.add('hidden');
            el.tableWrap.classList.remove('hidden');
            renderTable(pagedList);
        } else {
            el.tableWrap.classList.add('hidden');
            el.membersCardRoot.classList.remove('hidden');
            renderCardGrid(pagedList);
        }

        renderPagination(list.length, totalPages, startIdx, endIdx);
    }

    function renderTable(list) {
        el.membersTableBody.innerHTML = '';

        list.forEach(member => {
            const memberClanKeys = getMemberClans(member);
            const clanMeta = getClanMeta(memberClanKeys[0] || member.clan);
            const tr = document.createElement('tr');

            // Member cell
            const tdMember = document.createElement('td');
            const memberCell = document.createElement('div');
            memberCell.className = 'member-cell';

            const img = document.createElement('img');
            img.className = 'member-thumb';
            img.src = app.sanitizeUrl(member.avatar_url) || clanMeta.defaultAvatar;
            img.alt = member.name;
            img.onerror = () => { img.src = clanMeta.defaultAvatar; };

            const nameSpan = document.createElement('span');
            nameSpan.className = 'member-name';
            nameSpan.textContent = member.name;

            memberCell.appendChild(img);
            memberCell.appendChild(nameSpan);
            tdMember.appendChild(memberCell);

            // Clan cell
            const tdClan = document.createElement('td');
            const pillsWrap = document.createElement('div');
            pillsWrap.className = 'clan-pills-wrap';
            memberClanKeys.forEach(ck => {
                const cMeta = getClanMeta(ck);
                const clanPill = document.createElement('span');
                clanPill.className = `clan-pill clan-${cMeta.key || 'default'}`;
                clanPill.textContent = cMeta.label;
                pillsWrap.appendChild(clanPill);
            });
            tdClan.appendChild(pillsWrap);

            // Category cell
            const tdCat = document.createElement('td');
            tdCat.textContent = member.category;

            // Role cell
            const tdRole = document.createElement('td');
            const roleBadge = document.createElement('span');
            const roleKey = app.ROLES[member.role_key] ? member.role_key : 'member';
            roleBadge.className = `role-badge ${roleKey}`;
            roleBadge.textContent = member.role_label;
            tdRole.appendChild(roleBadge);

            // Sort order cell
            const tdOrder = document.createElement('td');
            tdOrder.textContent = String(member.sort_order ?? 0);

            // Facebook cell
            const tdFb = document.createElement('td');
            const safeFb = app.sanitizeUrl(member.facebook_url);
            if (safeFb) {
                const a = document.createElement('a');
                a.href = safeFb;
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
                a.className = 'btn btn-sm';
                a.innerHTML = '<i class="fa-brands fa-facebook"></i> เปิดลิงก์';
                tdFb.appendChild(a);
            } else {
                tdFb.textContent = '-';
                tdFb.style.color = '#64748b';
            }

            // Actions cell
            const tdActions = document.createElement('td');
            const actionsWrap = document.createElement('div');
            actionsWrap.className = 'actions-cell';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-sm';
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i> แก้ไข';
            editBtn.addEventListener('click', () => openMemberModal(member));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-sm btn-danger';
            delBtn.innerHTML = '<i class="fa-solid fa-trash"></i> ลบ';
            delBtn.addEventListener('click', () => openDeleteModal(member));

            actionsWrap.appendChild(editBtn);
            actionsWrap.appendChild(delBtn);
            tdActions.appendChild(actionsWrap);

            tr.appendChild(tdMember);
            tr.appendChild(tdClan);
            tr.appendChild(tdCat);
            tr.appendChild(tdRole);
            tr.appendChild(tdOrder);
            tr.appendChild(tdFb);
            tr.appendChild(tdActions);

            el.membersTableBody.appendChild(tr);
        });
    }

    function getDefaultRoleForCategory(category) {
        const cat = (category || '').trim().toUpperCase();
        if (cat.includes('FOUNDER')) return { role_key: 'founder', role_label: 'Founder' };
        if (cat.includes('LEADER')) return { role_key: 'leader', role_label: 'Leader' };
        if (cat.includes('SUPPORT')) return { role_key: 'support', role_label: 'Support' };
        if (cat.includes('ROLEPLAY')) return { role_key: 'rp', role_label: 'Member Roleplay' };
        if (cat.includes('ESPORTS')) return { role_key: 'rp', role_label: 'Member Esports' };
        return { role_key: 'member', role_label: 'Member' };
    }

    function inferRoleKey(roleLabel, category) {
        const label = (roleLabel || '').trim().toLowerCase();
        if (label.includes('founder')) return 'founder';
        if (label.includes('leader')) return 'leader';
        if (label.includes('support')) return 'support';
        if (label.includes('roleplay') || label === 'rp' || label.includes('esports')) return 'rp';
        if (label === 'member') return 'member';
        return getDefaultRoleForCategory(category).role_key;
    }

    function updatePreview() {
        const checkedClans = getSelectedMemberClans();
        const clanMeta = getClanMeta(checkedClans[0] || (allClans[0] && allClans[0].key));
        const safeImg = app.sanitizeUrl(el.memberAvatarUrl.value) || clanMeta.defaultAvatar;
        el.previewAvatar.src = safeImg;
        el.previewAvatar.onerror = () => { el.previewAvatar.src = clanMeta.defaultAvatar; };
        el.previewName.textContent = el.memberName.value.trim() || 'ชื่อสมาชิก';
        const roleKey = inferRoleKey(el.memberRoleLabel.value, el.memberCategory.value);
        el.previewRole.className = `role-badge ${roleKey}`;
        el.previewRole.textContent = el.memberRoleLabel.value.trim() || app.ROLES[roleKey].label;
    }

    function openMemberModal(member = null) {
        populateClanSelects();
        populateCategorySelects();
        const availableCats = getCategoryNames();
        const availableClanKeys = allClans.map(c => c.key);
        if (member) {
            const existingClans = getMemberClans(member).filter(ck => availableClanKeys.includes(ck));
            el.modalTitle.textContent = 'แก้ไขข้อมูลสมาชิก';
            el.memberId.value = member.id;
            renderClanChecklist(existingClans.length ? existingClans : (availableClanKeys[0] ? [availableClanKeys[0]] : []));
            el.memberCategory.value = availableCats.includes(member.category) ? member.category : (availableCats[0] || '');
            el.memberRoleLabel.value = member.role_label;
            el.memberName.value = member.name;
            el.memberSortOrder.value = member.sort_order ?? 0;
            el.memberAvatarUrl.value = member.avatar_url || '';
            el.memberFacebookUrl.value = member.facebook_url || '';
        } else {
            const defaultClan = (selectedClan !== 'all' && availableClanKeys.includes(selectedClan))
                ? selectedClan
                : (availableClanKeys[0] || 'verdra');
            const clanMeta = getClanMeta(defaultClan);
            const preferredCat = (selectedCategory !== 'all' && availableCats.includes(selectedCategory))
                ? selectedCategory
                : (availableCats.includes('MEMBERS') ? 'MEMBERS' : (availableCats[0] || ''));
            const defaultRole = getDefaultRoleForCategory(preferredCat);
            el.modalTitle.textContent = 'เพิ่มสมาชิกใหม่';
            el.memberId.value = '';
            renderClanChecklist(defaultClan ? [defaultClan] : []);
            el.memberCategory.value = preferredCat;
            el.memberRoleLabel.value = defaultRole.role_label;
            el.memberName.value = '';
            el.memberSortOrder.value = '';
            el.memberAvatarUrl.value = clanMeta.defaultAvatar;
            el.memberFacebookUrl.value = '';
        }
        updatePreview();
        el.memberModal.classList.remove('hidden');
        el.memberName.focus();
    }

    function openClanModal() {
        clanKeyManuallyEdited = false;
        renderClanManageList();
        el.clanModal.classList.remove('hidden');
        el.newClanLabel.focus();
    }

    function closeClanModal() {
        el.clanModal.classList.add('hidden');
    }

    function renderClanManageList() {
        el.clanManageList.innerHTML = '';
        if (!allClans.length) {
            el.clanManageList.innerHTML = '<div class="empty-state" style="padding: 20px;">ยังไม่มีสังกัด</div>';
            return;
        }

        allClans.forEach(clan => {
            const memberCount = allMembers.filter(m => getMemberClans(m).includes(clan.key)).length;
            const item = document.createElement('div');
            item.className = 'category-manage-item';

            const info = document.createElement('div');
            info.className = 'category-manage-info';

            const img = document.createElement('img');
            img.className = 'clan-manage-thumb';
            img.src = app.sanitizeUrl(clan.default_avatar) || app.DEFAULT_VERDRA_AVATAR;
            img.alt = clan.label;
            img.onerror = () => { img.src = app.DEFAULT_VERDRA_AVATAR; };

            const textWrap = document.createElement('div');
            const nameEl = document.createElement('div');
            nameEl.className = 'category-manage-name';
            nameEl.textContent = clan.label;

            const metaEl = document.createElement('div');
            metaEl.className = 'category-manage-meta';
            const homeTag = clan.show_on_home ? 'แสดงหน้าแรก' : 'ซ่อนหน้าแรก';
            metaEl.textContent = `${clan.key} • ลำดับ ${clan.sort_order ?? 0} • ${memberCount} คน • ${homeTag}`;

            textWrap.appendChild(nameEl);
            textWrap.appendChild(metaEl);
            info.appendChild(img);
            info.appendChild(textWrap);

            const actions = document.createElement('div');
            actions.className = 'clan-manage-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-sm';
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i> แก้ไข';
            editBtn.disabled = !clansTableReady;
            editBtn.addEventListener('click', () => openEditClanModal(clan));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-sm btn-danger';
            delBtn.innerHTML = '<i class="fa-solid fa-trash"></i> ลบ';
            delBtn.disabled = !clansTableReady;
            delBtn.addEventListener('click', () => openDeleteClanModal(clan, memberCount));

            actions.appendChild(editBtn);
            actions.appendChild(delBtn);

            item.appendChild(info);
            item.appendChild(actions);
            el.clanManageList.appendChild(item);
        });
    }

    function openEditClanModal(clan) {
        el.editClanId.value = clan.id;
        el.editClanLabel.value = clan.label;
        el.editClanOrder.value = clan.sort_order ?? 0;
        el.editClanAvatar.value = clan.default_avatar || '';
        el.editClanShowOnHome.checked = Boolean(clan.show_on_home);
        el.editClanModal.classList.remove('hidden');
        el.editClanLabel.focus();
    }

    function closeEditClanModal() {
        el.editClanModal.classList.add('hidden');
    }

    async function handleSaveEditClan(e) {
        e.preventDefault();
        if (!clansTableReady) return;
        const id = el.editClanId.value.trim();
        const label = el.editClanLabel.value.trim();
        const sort_order = Number(el.editClanOrder.value || 0);
        const avatarInput = el.editClanAvatar.value.trim();
        const default_avatar = avatarInput || app.DEFAULT_VERDRA_AVATAR;
        const show_on_home = Boolean(el.editClanShowOnHome.checked);

        if (!id || !label) return;
        if (avatarInput && !app.sanitizeUrl(avatarInput)) {
            showToast('ลิงก์โลโก้ต้องขึ้นต้นด้วย http:// หรือ https://', 'error');
            return;
        }

        el.saveEditClanBtn.disabled = true;
        try {
            const { error } = await client
                .from('clans')
                .update({ label, sort_order, default_avatar, show_on_home })
                .eq('id', id);
            if (error) throw error;
            closeEditClanModal();
            await loadMembers();
            showToast(`แก้ไขสังกัด "${label}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('แก้ไขสังกัดไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.saveEditClanBtn.disabled = false;
        }
    }

    async function handleAddClan(e) {
        e.preventDefault();
        if (!clansTableReady) {
            showToast('กรุณารันคำสั่ง SQL สร้างตาราง clans ก่อน', 'error');
            return;
        }
        const label = el.newClanLabel.value.trim();
        const key = el.newClanKey.value.trim().toLowerCase();
        const avatarInput = el.newClanAvatar.value.trim();
        const default_avatar = avatarInput || app.DEFAULT_VERDRA_AVATAR;
        const show_on_home = Boolean(el.newClanShowOnHome.checked);

        if (!label || !key) return;
        if (!/^[a-z0-9_-]+$/.test(key)) {
            showToast('รหัสสังกัดใช้ได้เฉพาะตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข - และ _', 'error');
            return;
        }
        if (avatarInput && !app.sanitizeUrl(avatarInput)) {
            showToast('ลิงก์โลโก้ต้องขึ้นต้นด้วย http:// หรือ https://', 'error');
            return;
        }
        if (allClans.some(c => c.key === key)) {
            showToast('มีรหัสสังกัดนี้อยู่แล้ว', 'error');
            return;
        }

        const orderRaw = el.newClanOrder.value.trim();
        const maxOrder = allClans.reduce((max, c) => Math.max(max, Number(c.sort_order) || 0), 0);
        const sort_order = orderRaw !== '' ? Number(orderRaw) : maxOrder + 1;
        const page_href = `clan.html?clan=${encodeURIComponent(key)}`;

        el.addClanSubmitBtn.disabled = true;
        try {
            const { error } = await client
                .from('clans')
                .insert({ key, label, default_avatar, page_href, show_on_home, sort_order });
            if (error) throw error;
            el.newClanLabel.value = '';
            el.newClanKey.value = '';
            el.newClanAvatar.value = '';
            el.newClanOrder.value = '';
            el.newClanShowOnHome.checked = true;
            clanKeyManuallyEdited = false;
            await loadMembers();
            showToast(`เพิ่มสังกัด "${label}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('เพิ่มสังกัดไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.addClanSubmitBtn.disabled = false;
        }
    }

    function openDeleteClanModal(clan, memberCount) {
        pendingDeleteClan = { ...clan, memberCount };
        const otherClans = allClans.filter(c => c.key !== clan.key);
        const moveRadio = document.querySelector('input[name="deleteClanMode"][value="move"]');
        const purgeRadio = document.querySelector('input[name="deleteClanMode"][value="purge"]');

        if (memberCount > 0) {
            el.deleteClanDesc.textContent = `สังกัด "${clan.label}" มีสมาชิกอยู่ ${memberCount} คน กรุณาเลือกว่าจะจัดการสมาชิกเหล่านี้อย่างไร:`;
            el.deleteClanMemberOptions.classList.remove('hidden');

            el.deleteClanMoveTarget.innerHTML = '';
            otherClans.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.key;
                opt.textContent = c.label;
                el.deleteClanMoveTarget.appendChild(opt);
            });

            if (otherClans.length > 0) {
                moveRadio.disabled = false;
                moveRadio.checked = true;
                el.deleteClanMoveTarget.disabled = false;
            } else {
                moveRadio.disabled = true;
                purgeRadio.checked = true;
                el.deleteClanMoveTarget.disabled = true;
            }
        } else {
            el.deleteClanDesc.textContent = `คุณต้องการลบสังกัด "${clan.label}" ใช่หรือไม่?`;
            el.deleteClanMemberOptions.classList.add('hidden');
        }

        el.deleteClanModal.classList.remove('hidden');
    }

    function closeDeleteClanModal() {
        pendingDeleteClan = null;
        el.deleteClanModal.classList.add('hidden');
    }

    async function handleConfirmDeleteClan() {
        if (!pendingDeleteClan || !clansTableReady) return;
        const clan = pendingDeleteClan;
        const modeEl = document.querySelector('input[name="deleteClanMode"]:checked');
        const mode = modeEl ? modeEl.value : 'move';

        el.confirmDeleteClanBtn.disabled = true;
        try {
            if (clan.memberCount > 0) {
                const affected = allMembers.filter(m => getMemberClans(m).includes(clan.key));
                const targetKey = mode === 'move' ? el.deleteClanMoveTarget.value : '';
                if (mode === 'move' && !targetKey) {
                    throw new Error('กรุณาเลือกสังกัดปลายทาง');
                }

                for (const m of affected) {
                    const remaining = getMemberClans(m).filter(ck => ck !== clan.key);
                    if (remaining.length > 0) {
                        // ถ้ายังอยู่สังกัดอื่นด้วย ให้เอาเฉพาะสังกัดที่ลบออก
                        const { error: updErr } = await client
                            .from('members')
                            .update({ clans: remaining, clan: remaining[0] })
                            .eq('id', m.id);
                        if (updErr) throw updErr;
                    } else if (mode === 'move') {
                        const { error: moveErr } = await client
                            .from('members')
                            .update({ clans: [targetKey], clan: targetKey })
                            .eq('id', m.id);
                        if (moveErr) throw moveErr;
                    } else {
                        const { error: purgeErr } = await client
                            .from('members')
                            .delete()
                            .eq('id', m.id);
                        if (purgeErr) throw purgeErr;
                    }
                }
            }

            const { error } = await client
                .from('clans')
                .delete()
                .eq('id', clan.id);
            if (error) throw error;

            if (selectedClan === clan.key) {
                selectedClan = 'all';
            }
            closeDeleteClanModal();
            await loadMembers();
            showToast(`ลบสังกัด "${clan.label}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('ลบสังกัดไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.confirmDeleteClanBtn.disabled = false;
        }
    }

    function openCategoryModal() {
        renderCategoryManageList();
        el.categoryModal.classList.remove('hidden');
        el.newCategoryName.focus();
    }

    function closeCategoryModal() {
        el.categoryModal.classList.add('hidden');
    }

    function renderCategoryManageList() {
        el.categoryManageList.innerHTML = '';
        const list = allCategories;
        if (!list.length) {
            el.categoryManageList.innerHTML = '<div class="empty-state" style="padding: 20px;">ยังไม่มีหมวดหมู่</div>';
            return;
        }

        list.forEach(cat => {
            const memberCount = allMembers.filter(m => m.category === cat.name).length;
            const item = document.createElement('div');
            item.className = 'category-manage-item';

            const info = document.createElement('div');
            info.className = 'category-manage-info';

            const nameEl = document.createElement('span');
            nameEl.className = 'category-manage-name';
            nameEl.textContent = cat.name;

            const metaEl = document.createElement('span');
            metaEl.className = 'category-manage-meta';
            metaEl.textContent = `ลำดับ ${cat.sort_order ?? 0} • ${memberCount} คน`;

            info.appendChild(nameEl);
            info.appendChild(metaEl);

            const actions = document.createElement('div');
            actions.className = 'clan-manage-actions';

            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'btn btn-sm';
            editBtn.innerHTML = '<i class="fa-solid fa-pen"></i> แก้ไข';
            editBtn.disabled = !categoriesTableReady;
            editBtn.addEventListener('click', () => openEditCategoryModal(cat));

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'btn btn-sm btn-danger';
            delBtn.innerHTML = '<i class="fa-solid fa-trash"></i> ลบ';
            delBtn.disabled = !categoriesTableReady;
            delBtn.addEventListener('click', () => openDeleteCategoryModal(cat, memberCount));

            actions.appendChild(editBtn);
            actions.appendChild(delBtn);

            item.appendChild(info);
            item.appendChild(actions);
            el.categoryManageList.appendChild(item);
        });
    }

    function openEditCategoryModal(cat) {
        el.editCategoryId.value = cat.id;
        el.editCategoryOldName.value = cat.name;
        el.editCategoryName.value = cat.name;
        el.editCategoryOrder.value = cat.sort_order ?? 0;
        el.editCategoryModal.classList.remove('hidden');
        el.editCategoryName.focus();
    }

    function closeEditCategoryModal() {
        el.editCategoryModal.classList.add('hidden');
    }

    async function handleSaveEditCategory(e) {
        e.preventDefault();
        if (!categoriesTableReady) return;
        const id = el.editCategoryId.value.trim();
        const oldName = el.editCategoryOldName.value.trim();
        const newName = el.editCategoryName.value.trim().toUpperCase();
        const sort_order = Number(el.editCategoryOrder.value || 0);

        if (!id || !newName) return;
        if (newName !== oldName && allCategories.some(c => c.name.toUpperCase() === newName)) {
            showToast('มีชื่อหมวดหมู่นี้อยู่แล้ว', 'error');
            return;
        }

        el.saveEditCategoryBtn.disabled = true;
        try {
            const { error } = await client
                .from('categories')
                .update({ name: newName, sort_order })
                .eq('id', id);
            if (error) throw error;

            if (newName !== oldName) {
                const { error: memberErr } = await client
                    .from('members')
                    .update({ category: newName })
                    .eq('category', oldName);
                if (memberErr) throw memberErr;
                if (selectedCategory === oldName) {
                    selectedCategory = newName;
                }
            }

            closeEditCategoryModal();
            await loadMembers();
            showToast(`อัปเดตหมวดหมู่ "${newName}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('แก้ไขหมวดหมู่ไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.saveEditCategoryBtn.disabled = false;
        }
    }

    async function handleAddCategory(e) {
        e.preventDefault();
        if (!categoriesTableReady) {
            showToast('กรุณารันคำสั่ง SQL สร้างตาราง categories ก่อน', 'error');
            return;
        }
        const name = el.newCategoryName.value.trim().toUpperCase();
        if (!name) return;

        if (allCategories.some(c => c.name.toUpperCase() === name)) {
            showToast('มีชื่อหมวดหมู่นี้อยู่แล้ว', 'error');
            return;
        }

        const orderRaw = el.newCategoryOrder.value.trim();
        const maxOrder = allCategories.reduce((max, c) => Math.max(max, Number(c.sort_order) || 0), 0);
        const sort_order = orderRaw !== '' ? Number(orderRaw) : maxOrder + 1;

        el.addCategorySubmitBtn.disabled = true;
        try {
            const { error } = await client.from('categories').insert({ name, sort_order });
            if (error) throw error;
            el.newCategoryName.value = '';
            el.newCategoryOrder.value = '';
            await loadMembers();
            showToast(`เพิ่มหมวดหมู่ "${name}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('เพิ่มหมวดหมู่ไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.addCategorySubmitBtn.disabled = false;
        }
    }

    function openDeleteCategoryModal(cat, memberCount) {
        pendingDeleteCategory = { ...cat, memberCount };
        const otherCategories = allCategories.filter(c => c.name !== cat.name);
        const moveRadio = document.querySelector('input[name="deleteCategoryMode"][value="move"]');
        const purgeRadio = document.querySelector('input[name="deleteCategoryMode"][value="purge"]');

        if (memberCount > 0) {
            el.deleteCategoryDesc.textContent = `หมวดหมู่ "${cat.name}" มีสมาชิกอยู่ ${memberCount} คน กรุณาเลือกว่าจะจัดการสมาชิกเหล่านี้อย่างไร:`;
            el.deleteCategoryMemberOptions.classList.remove('hidden');

            el.deleteCategoryMoveTarget.innerHTML = '';
            otherCategories.forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.name;
                opt.textContent = c.name;
                el.deleteCategoryMoveTarget.appendChild(opt);
            });

            if (otherCategories.length > 0) {
                moveRadio.disabled = false;
                moveRadio.checked = true;
                el.deleteCategoryMoveTarget.disabled = false;
            } else {
                moveRadio.disabled = true;
                purgeRadio.checked = true;
                el.deleteCategoryMoveTarget.disabled = true;
            }
        } else {
            el.deleteCategoryDesc.textContent = `คุณต้องการลบหมวดหมู่ "${cat.name}" ใช่หรือไม่?`;
            el.deleteCategoryMemberOptions.classList.add('hidden');
        }

        el.deleteCategoryModal.classList.remove('hidden');
    }

    function closeDeleteCategoryModal() {
        pendingDeleteCategory = null;
        el.deleteCategoryModal.classList.add('hidden');
    }

    async function handleConfirmDeleteCategory() {
        if (!pendingDeleteCategory || !categoriesTableReady) return;
        const cat = pendingDeleteCategory;
        const modeEl = document.querySelector('input[name="deleteCategoryMode"]:checked');
        const mode = modeEl ? modeEl.value : 'move';

        el.confirmDeleteCategoryBtn.disabled = true;
        try {
            if (cat.memberCount > 0) {
                if (mode === 'move') {
                    const targetCat = el.deleteCategoryMoveTarget.value;
                    if (!targetCat) throw new Error('กรุณาเลือกหมวดหมู่ปลายทาง');
                    const { error: moveErr } = await client
                        .from('members')
                        .update({ category: targetCat })
                        .eq('category', cat.name);
                    if (moveErr) throw moveErr;
                } else {
                    const { error: purgeErr } = await client
                        .from('members')
                        .delete()
                        .eq('category', cat.name);
                    if (purgeErr) throw purgeErr;
                }
            }

            const { error } = await client
                .from('categories')
                .delete()
                .eq('id', cat.id);
            if (error) throw error;

            if (selectedCategory === cat.name) {
                selectedCategory = 'all';
            }
            closeDeleteCategoryModal();
            await loadMembers();
            showToast(`ลบหมวดหมู่ "${cat.name}" เรียบร้อยแล้ว`);
        } catch (err) {
            showToast('ลบหมวดหมู่ไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.confirmDeleteCategoryBtn.disabled = false;
        }
    }

    function closeMemberModal() {
        el.memberModal.classList.add('hidden');
    }

    function openDeleteModal(member) {
        pendingDeleteMember = member;
        const clanLabels = getMemberClans(member).map(ck => getClanMeta(ck).label).join(', ');
        el.deleteConfirmText.textContent = `คุณต้องการลบ "${member.name}" (${clanLabels}) ใช่หรือไม่?`;
        el.deleteModal.classList.remove('hidden');
    }

    function closeDeleteModal() {
        pendingDeleteMember = null;
        el.deleteModal.classList.add('hidden');
    }

    function getNextSortOrder(category) {
        const catMembers = allMembers.filter(m => m.category === category);
        return catMembers.length + 1;
    }

    async function resequenceCategory(category, targetMemberId = null, targetPosition = null) {
        if (!category) return;
        const { data, error } = await client
            .from('members')
            .select('id, sort_order, created_at')
            .eq('category', category)
            .order('sort_order', { ascending: true })
            .order('created_at', { ascending: true })
            .order('id', { ascending: true });

        if (error || !Array.isArray(data)) throw error || new Error('Unable to resequence');

        const list = [...data];
        if (targetMemberId) {
            const idx = list.findIndex(item => item.id === targetMemberId);
            if (idx !== -1) {
                const [moved] = list.splice(idx, 1);
                const pos = Number(targetPosition);
                const insertIdx = Number.isFinite(pos) && pos >= 1
                    ? Math.min(list.length, pos - 1)
                    : list.length;
                list.splice(insertIdx, 0, moved);
            }
        }

        const updates = [];
        list.forEach((item, index) => {
            const nextOrder = index + 1;
            if (Number(item.sort_order) !== nextOrder) {
                updates.push(
                    client.from('members').update({ sort_order: nextOrder }).eq('id', item.id)
                );
            }
        });

        if (updates.length > 0) {
            const results = await Promise.all(updates);
            const failed = results.find(r => r.error);
            if (failed && failed.error) throw failed.error;
        }
    }

    function downloadTextFile(filename, content, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function handleExportJson() {
        const dateStamp = new Date().toISOString().slice(0, 10);
        const payload = {
            exported_at: new Date().toISOString(),
            total_clans: allClans.length,
            total_categories: allCategories.length,
            total_members: allMembers.length,
            clans: allClans,
            categories: allCategories,
            members: sortMembersForDisplay(allMembers)
        };
        downloadTextFile(
            `verdra-backup-${dateStamp}.json`,
            JSON.stringify(payload, null, 2),
            'application/json;charset=utf-8'
        );
        showToast(`สำรองข้อมูล JSON เรียบร้อย (${allMembers.length} คน)`);
    }

    function escapeCsvCell(value) {
        const str = String(value ?? '');
        if (/[",\r\n]/.test(str)) {
            return '"' + str.replace(/"/g, '""') + '"';
        }
        return str;
    }

    function handleExportCsv() {
        const dateStamp = new Date().toISOString().slice(0, 10);
        const rows = sortMembersForDisplay(getFilteredMembers());
        const headers = ['name', 'clans', 'category', 'role_key', 'role_label', 'sort_order', 'avatar_url', 'facebook_url'];
        const lines = [headers.join(',')];

        rows.forEach(member => {
            const clansText = getMemberClans(member).join(' | ');
            lines.push([
                member.name,
                clansText,
                member.category,
                member.role_key,
                member.role_label,
                member.sort_order ?? 0,
                member.avatar_url,
                member.facebook_url || ''
            ].map(escapeCsvCell).join(','));
        });

        downloadTextFile(
            `verdra-members-${dateStamp}.csv`,
            '\uFEFF' + lines.join('\r\n'),
            'text/csv;charset=utf-8'
        );
        showToast(`ส่งออก CSV เรียบร้อย (${rows.length} คน)`);
    }

    async function handleSaveMember(e) {
        e.preventDefault();
        const id = el.memberId.value.trim();
        const existingMember = id ? allMembers.find(m => m.id === id) : null;
        const oldCategory = existingMember ? existingMember.category : null;
        const clans = getSelectedMemberClans();
        const clan = clans[0] || '';
        const category = el.memberCategory.value;
        const role_label = el.memberRoleLabel.value.trim();
        const role_key = inferRoleKey(role_label, category);
        const name = el.memberName.value.trim();
        const avatar_url = el.memberAvatarUrl.value.trim();
        const facebook_url = el.memberFacebookUrl.value.trim();
        const sortRaw = el.memberSortOrder.value.trim();
        const desiredOrder = sortRaw !== ''
            ? Math.max(1, Number(sortRaw))
            : (existingMember && oldCategory === category
                ? (Number(existingMember.sort_order) || 1)
                : getNextSortOrder(category));

        if (clans.length === 0) {
            showToast('กรุณาเลือกสังกัดอย่างน้อย 1 สังกัด', 'error');
            return;
        }

        if (!name || !avatar_url || !role_label) {
            showToast('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน', 'error');
            return;
        }

        if (!app.sanitizeUrl(avatar_url)) {
            showToast('ลิงก์รูปโปรไฟล์ต้องขึ้นต้นด้วย http:// หรือ https://', 'error');
            return;
        }

        if (facebook_url && !app.sanitizeUrl(facebook_url)) {
            showToast('ลิงก์ Facebook ต้องขึ้นต้นด้วย http:// หรือ https://', 'error');
            return;
        }

        el.saveMemberBtn.disabled = true;
        try {
            const payload = { clan, clans, category, role_key, role_label, name, avatar_url, facebook_url, sort_order: desiredOrder };
            let savedId = id;
            if (id) {
                const res = await client.from('members').update(payload).eq('id', id);
                if (res.error) throw res.error;
            } else {
                const res = await client.from('members').insert(payload).select('id').single();
                if (res.error) throw res.error;
                savedId = res.data.id;
            }

            await resequenceCategory(category, savedId, desiredOrder);
            if (oldCategory && oldCategory !== category) {
                await resequenceCategory(oldCategory);
            }

            closeMemberModal();
            await loadMembers();
            showToast(id ? 'อัปเดตข้อมูลและจัดลำดับใหม่เรียบร้อยแล้ว' : 'เพิ่มสมาชิกใหม่เรียบร้อยแล้ว');
        } catch (err) {
            showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.saveMemberBtn.disabled = false;
        }
    }

    async function handleConfirmDelete() {
        if (!pendingDeleteMember) return;
        const deletedCategory = pendingDeleteMember.category;
        el.confirmDeleteBtn.disabled = true;
        try {
            const { error } = await client
                .from('members')
                .delete()
                .eq('id', pendingDeleteMember.id);

            if (error) throw error;
            await resequenceCategory(deletedCategory);
            closeDeleteModal();
            await loadMembers();
            showToast('ลบสมาชิกและจัดลำดับใหม่เรียบร้อยแล้ว');
        } catch (err) {
            showToast('ลบไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.confirmDeleteBtn.disabled = false;
        }
    }

    function showLoginSuccessSplash(email) {
        el.loginView.classList.add('hidden');
        el.loginSuccessText.textContent = `ยินดีต้อนรับ ${formatAdminDisplay(email)} • กำลังเข้าสู่หน้าหลังบ้าน...`;
        // รีเซ็ตแอนิเมชันติ๊กถูกและแถบโหลดทุกครั้งที่ล็อกอิน
        el.successCheckWrap.classList.remove('animate');
        el.loginProgressFill.style.animation = 'none';
        void el.successCheckWrap.offsetWidth;
        el.successCheckWrap.classList.add('animate');
        el.loginProgressFill.style.animation = '';
        el.loginSuccessView.classList.remove('hidden');
    }

    async function handleLogin(e) {
        e.preventDefault();
        showLoginError('');
        el.loginSubmitBtn.disabled = true;

        try {
            const email = normalizeLoginEmail(el.loginEmail.value);
            const password = el.loginPassword.value;
            const { data, error } = await client.auth.signInWithPassword({ email, password });

            if (error) throw error;

            const isAdmin = await verifyAdminAccess(data.user);
            if (!isAdmin) {
                await client.auth.signOut();
                showLoginError('บัญชีนี้ยังไม่ได้รับสิทธิ์เข้าใช้งานระบบแอดมิน');
                return;
            }

            showLoginSuccessSplash(data.user.email);
            await Promise.all([
                loadMembers(),
                new Promise(resolve => setTimeout(resolve, 1550))
            ]);
            el.loginSuccessView.classList.add('hidden');
            setAuthenticatedUI(data.user);
        } catch (err) {
            el.loginSuccessView.classList.add('hidden');
            el.loginView.classList.remove('hidden');
            showLoginError('เข้าสู่ระบบไม่สำเร็จ: ' + (err.message || 'กรุณาตรวจสอบชื่อผู้ใช้และรหัสผ่าน'));
        } finally {
            el.loginSubmitBtn.disabled = false;
        }
    }

    async function handleLogout() {
        await client.auth.signOut();
        allMembers = [];
        setAuthenticatedUI(null);
        showToast('ออกจากระบบแล้ว');
    }

    function bindEvents() {
        el.togglePasswordBtn.addEventListener('click', () => {
            const isHidden = el.loginPassword.type === 'password';
            el.loginPassword.type = isHidden ? 'text' : 'password';
            el.togglePasswordBtn.innerHTML = isHidden
                ? '<i class="fa-regular fa-eye-slash"></i>'
                : '<i class="fa-regular fa-eye"></i>';
        });

        el.loginForm.addEventListener('submit', handleLogin);
        el.logoutBtn.addEventListener('click', handleLogout);

        el.adminSearchInput.addEventListener('input', () => {
            currentPage = 1;
            renderMembersView();
        });

        el.viewGridBtn.addEventListener('click', () => {
            currentView = 'grid';
            el.viewGridBtn.classList.add('active');
            el.viewTableBtn.classList.remove('active');
            renderMembersView();
        });
        el.viewTableBtn.addEventListener('click', () => {
            currentView = 'table';
            el.viewTableBtn.classList.add('active');
            el.viewGridBtn.classList.remove('active');
            renderMembersView();
        });

        el.addMemberBtn.addEventListener('click', () => openMemberModal(null));
        el.exportJsonBtn.addEventListener('click', handleExportJson);
        el.exportCsvBtn.addEventListener('click', handleExportCsv);
        el.manageClansBtn.addEventListener('click', openClanModal);
        el.closeClanModalBtn.addEventListener('click', closeClanModal);
        el.doneClanModalBtn.addEventListener('click', closeClanModal);
        el.clanModal.addEventListener('click', (e) => {
            if (e.target === el.clanModal) closeClanModal();
        });
        el.newClanKey.addEventListener('input', () => {
            clanKeyManuallyEdited = el.newClanKey.value.trim().length > 0;
        });
        el.newClanLabel.addEventListener('input', () => {
            if (!clanKeyManuallyEdited) {
                el.newClanKey.value = el.newClanLabel.value
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9_-]+/g, '')
                    .slice(0, 32);
            }
        });
        el.addClanForm.addEventListener('submit', handleAddClan);

        el.closeDeleteClanModalBtn.addEventListener('click', closeDeleteClanModal);
        el.cancelDeleteClanBtn.addEventListener('click', closeDeleteClanModal);
        el.deleteClanModal.addEventListener('click', (e) => {
            if (e.target === el.deleteClanModal) closeDeleteClanModal();
        });
        el.confirmDeleteClanBtn.addEventListener('click', handleConfirmDeleteClan);

        el.manageCategoriesBtn.addEventListener('click', openCategoryModal);
        el.closeCategoryModalBtn.addEventListener('click', closeCategoryModal);
        el.doneCategoryModalBtn.addEventListener('click', closeCategoryModal);
        el.categoryModal.addEventListener('click', (e) => {
            if (e.target === el.categoryModal) closeCategoryModal();
        });
        el.addCategoryForm.addEventListener('submit', handleAddCategory);

        el.closeDeleteCategoryModalBtn.addEventListener('click', closeDeleteCategoryModal);
        el.cancelDeleteCategoryBtn.addEventListener('click', closeDeleteCategoryModal);
        el.deleteCategoryModal.addEventListener('click', (e) => {
            if (e.target === el.deleteCategoryModal) closeDeleteCategoryModal();
        });
        el.confirmDeleteCategoryBtn.addEventListener('click', handleConfirmDeleteCategory);

        el.closeEditCategoryModalBtn.addEventListener('click', closeEditCategoryModal);
        el.cancelEditCategoryBtn.addEventListener('click', closeEditCategoryModal);
        el.editCategoryModal.addEventListener('click', (e) => {
            if (e.target === el.editCategoryModal) closeEditCategoryModal();
        });
        el.editCategoryForm.addEventListener('submit', handleSaveEditCategory);

        el.closeEditClanModalBtn.addEventListener('click', closeEditClanModal);
        el.cancelEditClanBtn.addEventListener('click', closeEditClanModal);
        el.editClanModal.addEventListener('click', (e) => {
            if (e.target === el.editClanModal) closeEditClanModal();
        });
        el.editClanForm.addEventListener('submit', handleSaveEditClan);
        el.closeModalBtn.addEventListener('click', closeMemberModal);
        el.cancelModalBtn.addEventListener('click', closeMemberModal);
        el.memberModal.addEventListener('click', (e) => {
            if (e.target === el.memberModal) closeMemberModal();
        });

        el.memberCategory.addEventListener('change', () => {
            const roleInfo = getDefaultRoleForCategory(el.memberCategory.value);
            el.memberRoleLabel.value = roleInfo.role_label;
            updatePreview();
        });

        el.useDefaultAvatarBtn.addEventListener('click', () => {
            const checkedClans = getSelectedMemberClans();
            const clanMeta = getClanMeta(checkedClans[0] || (allClans[0] && allClans[0].key));
            if (clanMeta) {
                el.memberAvatarUrl.value = clanMeta.defaultAvatar;
                updatePreview();
            }
        });

        [el.memberRoleLabel, el.memberName, el.memberAvatarUrl].forEach(input => {
            input.addEventListener('input', updatePreview);
            input.addEventListener('change', updatePreview);
        });

        el.memberForm.addEventListener('submit', handleSaveMember);

        el.closeDeleteModalBtn.addEventListener('click', closeDeleteModal);
        el.cancelDeleteBtn.addEventListener('click', closeDeleteModal);
        el.deleteModal.addEventListener('click', (e) => {
            if (e.target === el.deleteModal) closeDeleteModal();
        });
        el.confirmDeleteBtn.addEventListener('click', handleConfirmDelete);
    }

    async function init() {
        if (!app.isSupabaseConfigured()) {
            el.configWarning.classList.remove('hidden');
            return;
        }

        client = app.getClient();
        bindEvents();

        const { data: { session } } = await client.auth.getSession();
        if (session && session.user) {
            const isAdmin = await verifyAdminAccess(session.user);
            if (isAdmin) {
                setAuthenticatedUI(session.user);
                await loadMembers();
                return;
            }
            await client.auth.signOut();
            showLoginError('บัญชีนี้ยังไม่ได้รับสิทธิ์ Admin');
        }

        setAuthenticatedUI(null);
    }

    document.addEventListener('DOMContentLoaded', init);
})();
