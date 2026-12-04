/**
 * ระบบหลังบ้าน Admin Panel สำหรับจัดการรายชื่อสมาชิกผ่าน Supabase Auth + RLS
 */
(function () {
    const app = window.VerdraApp;
    let client = null;
    let allMembers = [];
    let pendingDeleteMember = null;
    let toastTimer = null;

    const el = {
        configWarning: document.getElementById('configWarning'),
        loginView: document.getElementById('loginView'),
        dashboardView: document.getElementById('dashboardView'),
        adminEmailBadge: document.getElementById('adminEmailBadge'),
        logoutBtn: document.getElementById('logoutBtn'),
        loginForm: document.getElementById('loginForm'),
        loginEmail: document.getElementById('loginEmail'),
        loginPassword: document.getElementById('loginPassword'),
        togglePasswordBtn: document.getElementById('togglePasswordBtn'),
        loginError: document.getElementById('loginError'),
        loginSubmitBtn: document.getElementById('loginSubmitBtn'),
        statsGrid: document.getElementById('statsGrid'),
        adminSearchInput: document.getElementById('adminSearchInput'),
        clanFilter: document.getElementById('clanFilter'),
        categoryFilter: document.getElementById('categoryFilter'),
        addMemberBtn: document.getElementById('addMemberBtn'),
        membersTableBody: document.getElementById('membersTableBody'),
        tableEmptyState: document.getElementById('tableEmptyState'),
        memberModal: document.getElementById('memberModal'),
        modalTitle: document.getElementById('modalTitle'),
        memberForm: document.getElementById('memberForm'),
        memberId: document.getElementById('memberId'),
        memberClan: document.getElementById('memberClan'),
        memberCategory: document.getElementById('memberCategory'),
        memberRoleKey: document.getElementById('memberRoleKey'),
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
        toast: document.getElementById('toast')
    };

    function showToast(message, type = 'success') {
        el.toast.textContent = message;
        el.toast.className = `toast ${type}`;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.toast.classList.add('hidden');
        }, 3200);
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

    function setAuthenticatedUI(user) {
        if (user) {
            el.loginView.classList.add('hidden');
            el.dashboardView.classList.remove('hidden');
            el.adminEmailBadge.textContent = user.email || 'Admin';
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

    async function loadMembers() {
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
        renderStats();
        renderTable();
    }

    function renderStats() {
        const counts = { all: allMembers.length, cloudcus: 0, verdra: 0, soyvegan: 0, stepup: 0 };
        allMembers.forEach(m => {
            if (Object.prototype.hasOwnProperty.call(counts, m.clan)) {
                counts[m.clan] += 1;
            }
        });

        const currentFilter = el.clanFilter.value;
        const cards = [
            { key: 'all', label: 'ทั้งหมด (All)', value: counts.all },
            { key: 'cloudcus', label: 'Cloudcus', value: counts.cloudcus },
            { key: 'verdra', label: 'Verdra', value: counts.verdra },
            { key: 'soyvegan', label: 'Soyvegan', value: counts.soyvegan },
            { key: 'stepup', label: 'StepUp', value: counts.stepup }
        ];

        el.statsGrid.innerHTML = '';
        cards.forEach(item => {
            const card = document.createElement('div');
            card.className = `stat-card ${currentFilter === item.key ? 'active' : ''}`;
            card.innerHTML = `<div class="stat-label"></div><div class="stat-value"></div>`;
            card.querySelector('.stat-label').textContent = item.label;
            card.querySelector('.stat-value').textContent = String(item.value);
            card.addEventListener('click', () => {
                el.clanFilter.value = item.key;
                renderStats();
                renderTable();
            });
            el.statsGrid.appendChild(card);
        });
    }

    function getFilteredMembers() {
        const clan = el.clanFilter.value;
        const category = el.categoryFilter.value;
        const query = el.adminSearchInput.value.trim().toLowerCase();

        return allMembers.filter(m => {
            if (clan !== 'all' && m.clan !== clan) return false;
            if (category !== 'all' && m.category !== category) return false;
            if (query) {
                const hay = `${m.name} ${m.role_label} ${m.category} ${m.facebook_url || ''}`.toLowerCase();
                if (!hay.includes(query)) return false;
            }
            return true;
        });
    }

    function renderTable() {
        const list = getFilteredMembers();
        el.membersTableBody.innerHTML = '';

        if (list.length === 0) {
            el.tableEmptyState.classList.remove('hidden');
            return;
        }
        el.tableEmptyState.classList.add('hidden');

        list.forEach(member => {
            const clanMeta = app.CLANS[member.clan] || { label: member.clan, defaultAvatar: '' };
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
            const clanPill = document.createElement('span');
            clanPill.className = 'clan-pill';
            clanPill.textContent = clanMeta.label;
            tdClan.appendChild(clanPill);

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

    function updatePreview() {
        const clanMeta = app.CLANS[el.memberClan.value] || { defaultAvatar: '' };
        const safeImg = app.sanitizeUrl(el.memberAvatarUrl.value) || clanMeta.defaultAvatar;
        el.previewAvatar.src = safeImg;
        el.previewAvatar.onerror = () => { el.previewAvatar.src = clanMeta.defaultAvatar; };
        el.previewName.textContent = el.memberName.value.trim() || 'ชื่อสมาชิก';
        const roleKey = app.ROLES[el.memberRoleKey.value] ? el.memberRoleKey.value : 'member';
        el.previewRole.className = `role-badge ${roleKey}`;
        el.previewRole.textContent = el.memberRoleLabel.value.trim() || app.ROLES[roleKey].label;
    }

    function openMemberModal(member = null) {
        if (member) {
            el.modalTitle.textContent = 'แก้ไขข้อมูลสมาชิก';
            el.memberId.value = member.id;
            el.memberClan.value = member.clan;
            el.memberCategory.value = member.category;
            el.memberRoleKey.value = member.role_key;
            el.memberRoleLabel.value = member.role_label;
            el.memberName.value = member.name;
            el.memberSortOrder.value = member.sort_order ?? 0;
            el.memberAvatarUrl.value = member.avatar_url || '';
            el.memberFacebookUrl.value = member.facebook_url || '';
        } else {
            const selectedClan = el.clanFilter.value !== 'all' ? el.clanFilter.value : 'verdra';
            const clanMeta = app.CLANS[selectedClan] || app.CLANS.verdra;
            el.modalTitle.textContent = 'เพิ่มสมาชิกใหม่';
            el.memberId.value = '';
            el.memberClan.value = selectedClan;
            el.memberCategory.value = 'MEMBERS';
            el.memberRoleKey.value = 'member';
            el.memberRoleLabel.value = 'Member';
            el.memberName.value = '';
            el.memberSortOrder.value = '';
            el.memberAvatarUrl.value = clanMeta.defaultAvatar;
            el.memberFacebookUrl.value = '';
        }
        updatePreview();
        el.memberModal.classList.remove('hidden');
        el.memberName.focus();
    }

    function closeMemberModal() {
        el.memberModal.classList.add('hidden');
    }

    function openDeleteModal(member) {
        pendingDeleteMember = member;
        const clanLabel = (app.CLANS[member.clan] && app.CLANS[member.clan].label) || member.clan;
        el.deleteConfirmText.textContent = `คุณต้องการลบ "${member.name}" ออกจากสังกัด ${clanLabel} ใช่หรือไม่?`;
        el.deleteModal.classList.remove('hidden');
    }

    function closeDeleteModal() {
        pendingDeleteMember = null;
        el.deleteModal.classList.add('hidden');
    }

    function getNextSortOrder(clan) {
        const clanMembers = allMembers.filter(m => m.clan === clan);
        const maxOrder = clanMembers.reduce((max, m) => Math.max(max, Number(m.sort_order) || 0), 0);
        return maxOrder + 1;
    }

    async function handleSaveMember(e) {
        e.preventDefault();
        const id = el.memberId.value.trim();
        const clan = el.memberClan.value;
        const category = el.memberCategory.value;
        const role_key = el.memberRoleKey.value;
        const role_label = el.memberRoleLabel.value.trim();
        const name = el.memberName.value.trim();
        const avatar_url = el.memberAvatarUrl.value.trim();
        const facebook_url = el.memberFacebookUrl.value.trim();
        const sortRaw = el.memberSortOrder.value.trim();
        const sort_order = sortRaw !== '' ? Number(sortRaw) : (id ? 0 : getNextSortOrder(clan));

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
            const payload = { clan, category, role_key, role_label, name, avatar_url, facebook_url, sort_order };
            let res;
            if (id) {
                res = await client.from('members').update(payload).eq('id', id);
            } else {
                res = await client.from('members').insert(payload);
            }

            if (res.error) throw res.error;
            closeMemberModal();
            await loadMembers();
            showToast(id ? 'อัปเดตข้อมูลสมาชิกเรียบร้อยแล้ว' : 'เพิ่มสมาชิกใหม่เรียบร้อยแล้ว');
        } catch (err) {
            showToast('บันทึกไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.saveMemberBtn.disabled = false;
        }
    }

    async function handleConfirmDelete() {
        if (!pendingDeleteMember) return;
        el.confirmDeleteBtn.disabled = true;
        try {
            const { error } = await client
                .from('members')
                .delete()
                .eq('id', pendingDeleteMember.id);

            if (error) throw error;
            closeDeleteModal();
            await loadMembers();
            showToast('ลบสมาชิกเรียบร้อยแล้ว');
        } catch (err) {
            showToast('ลบไม่สำเร็จ: ' + err.message, 'error');
        } finally {
            el.confirmDeleteBtn.disabled = false;
        }
    }

    async function handleLogin(e) {
        e.preventDefault();
        showLoginError('');
        el.loginSubmitBtn.disabled = true;

        try {
            const email = el.loginEmail.value.trim();
            const password = el.loginPassword.value;
            const { data, error } = await client.auth.signInWithPassword({ email, password });

            if (error) throw error;

            const isAdmin = await verifyAdminAccess(data.user);
            if (!isAdmin) {
                await client.auth.signOut();
                showLoginError('บัญชีนี้ยังไม่ได้รับสิทธิ์ Admin (กรุณาเพิ่มอีเมลในตาราง admin_users)');
                return;
            }

            setAuthenticatedUI(data.user);
            await loadMembers();
        } catch (err) {
            showLoginError('เข้าสู่ระบบไม่สำเร็จ: ' + (err.message || 'กรุณาตรวจสอบอีเมลและรหัสผ่าน'));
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

        el.adminSearchInput.addEventListener('input', renderTable);
        el.clanFilter.addEventListener('change', () => {
            renderStats();
            renderTable();
        });
        el.categoryFilter.addEventListener('change', renderTable);

        el.addMemberBtn.addEventListener('click', () => openMemberModal(null));
        el.closeModalBtn.addEventListener('click', closeMemberModal);
        el.cancelModalBtn.addEventListener('click', closeMemberModal);
        el.memberModal.addEventListener('click', (e) => {
            if (e.target === el.memberModal) closeMemberModal();
        });

        el.memberRoleKey.addEventListener('change', () => {
            const roleMeta = app.ROLES[el.memberRoleKey.value];
            if (roleMeta) {
                el.memberRoleLabel.value = roleMeta.label;
            }
            updatePreview();
        });

        el.useDefaultAvatarBtn.addEventListener('click', () => {
            const clanMeta = app.CLANS[el.memberClan.value];
            if (clanMeta) {
                el.memberAvatarUrl.value = clanMeta.defaultAvatar;
                updatePreview();
            }
        });

        [el.memberClan, el.memberRoleLabel, el.memberName, el.memberAvatarUrl].forEach(input => {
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
