/**
 * โหลดและแสดงผลรายชื่อสมาชิกแบบไดนามิกสำหรับหน้า Member.html, memberr.html, memberrr.html, memberrrr.html และ clan.html
 */
(function () {
    const app = window.VerdraApp;
    let activeCategory = 'ALL';
    let clanLabelMap = {};

    function getClanLabel(clanKey) {
        const key = String(clanKey || '').trim().toLowerCase();
        if (clanLabelMap[key]) return clanLabelMap[key];
        if (app.CLANS[key] && app.CLANS[key].label) return app.CLANS[key].label;
        return clanKey;
    }

    function createMemberCard(member, clanDefaultAvatar) {
        const card = document.createElement('div');
        card.className = 'member-card';
        card.dataset.name = (member.name || '').toLowerCase();
        card.dataset.role = (member.role_label || '').toLowerCase();

        const logoWrap = document.createElement('div');
        logoWrap.className = 'member-logo';

        const img = document.createElement('img');
        const safeAvatar = app.sanitizeUrl(member.avatar_url) || clanDefaultAvatar;
        img.src = safeAvatar;
        img.alt = member.name || 'Member Logo';
        img.loading = 'lazy';
        img.onerror = function () {
            if (img.src !== clanDefaultAvatar) {
                img.src = clanDefaultAvatar;
            }
        };
        logoWrap.appendChild(img);

        const info = document.createElement('div');
        info.className = 'member-info';

        const nameEl = document.createElement('h3');
        nameEl.textContent = member.name || '';
        info.appendChild(nameEl);

        const roleEl = document.createElement('span');
        const allowedRole = app.ROLES[member.role_key] ? member.role_key : 'member';
        roleEl.className = `role ${allowedRole}`;
        roleEl.textContent = member.role_label || (app.ROLES[allowedRole] ? app.ROLES[allowedRole].label : 'Member');
        info.appendChild(roleEl);

        const memberClans = Array.isArray(member.clans) && member.clans.length > 0
            ? member.clans
            : (member.clan ? [member.clan] : []);

        if (memberClans.length > 0) {
            const badgesWrap = document.createElement('div');
            badgesWrap.className = 'member-clan-badges';
            memberClans.forEach(ck => {
                const badge = document.createElement('span');
                badge.className = 'member-clan-badge';
                badge.textContent = getClanLabel(ck);
                badgesWrap.appendChild(badge);
            });
            info.appendChild(badgesWrap);
        }

        const safeFb = app.sanitizeUrl(member.facebook_url);
        if (safeFb) {
            const fbLink = document.createElement('a');
            fbLink.href = safeFb;
            fbLink.className = 'btn-fb';
            fbLink.target = '_blank';
            fbLink.rel = 'noopener noreferrer';
            fbLink.innerHTML = '<i class="fa-brands fa-facebook"></i> Facebook';
            info.appendChild(fbLink);
        }

        card.appendChild(logoWrap);
        card.appendChild(info);
        return card;
    }

    function groupMembersByCategory(members, categoryOrder) {
        const map = new Map();
        members.forEach(member => {
            const cat = (member.category || 'MEMBERS').trim();
            if (!map.has(cat)) map.set(cat, []);
            map.get(cat).push(member);
        });

        const ordered = [];
        const orderList = (categoryOrder && categoryOrder.length > 0) ? categoryOrder : app.CATEGORY_ORDER;
        orderList.forEach(cat => {
            if (map.has(cat)) {
                ordered.push([cat, map.get(cat)]);
                map.delete(cat);
            }
        });
        // เผื่อมีหมวดหมู่ที่แอดมินตั้งชื่อเพิ่มเติมในอนาคต
        map.forEach((list, cat) => ordered.push([cat, list]));
        return ordered;
    }

    function ensureFilterBar(container, grouped, totalCount) {
        let bar = document.getElementById('memberFilterBar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'memberFilterBar';
            bar.className = 'member-filter-bar';
            container.parentNode.insertBefore(bar, container);
        }

        bar.innerHTML = '';

        const items = [['ALL', totalCount], ...grouped.map(([cat, list]) => [cat, list.length])];
        items.forEach(([catKey, count]) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'filter-pill' + (activeCategory === catKey ? ' active' : '');
            btn.dataset.category = catKey;

            const labelSpan = document.createElement('span');
            labelSpan.textContent = catKey === 'ALL' ? 'ทั้งหมด' : catKey;

            const countSpan = document.createElement('span');
            countSpan.className = 'filter-pill-count';
            countSpan.textContent = String(count);

            btn.appendChild(labelSpan);
            btn.appendChild(countSpan);

            btn.addEventListener('click', () => {
                activeCategory = catKey;
                bar.querySelectorAll('.filter-pill').forEach(p => {
                    p.classList.toggle('active', p.dataset.category === activeCategory);
                });
                filterMembers();
            });

            bar.appendChild(btn);
        });
    }

    function ensureEmptySearchBox(container) {
        let emptyBox = document.getElementById('memberEmptySearch');
        if (!emptyBox) {
            emptyBox = document.createElement('div');
            emptyBox.id = 'memberEmptySearch';
            emptyBox.className = 'member-status-box member-empty-search';
            emptyBox.style.display = 'none';

            const msg = document.createElement('p');
            msg.textContent = 'ไม่พบสมาชิกที่ตรงกับคำค้นหาหรือหมวดหมู่ที่เลือก';

            const resetBtn = document.createElement('button');
            resetBtn.type = 'button';
            resetBtn.className = 'btn-reset-search';
            resetBtn.textContent = 'แสดงสมาชิกทั้งหมด';
            resetBtn.addEventListener('click', () => {
                const input = document.getElementById('memberSearch');
                if (input) input.value = '';
                activeCategory = 'ALL';
                const bar = document.getElementById('memberFilterBar');
                if (bar) {
                    bar.querySelectorAll('.filter-pill').forEach(p => {
                        p.classList.toggle('active', p.dataset.category === 'ALL');
                    });
                }
                filterMembers();
            });

            emptyBox.appendChild(msg);
            emptyBox.appendChild(resetBtn);
            container.appendChild(emptyBox);
        }
        return emptyBox;
    }

    function renderMembers(container, members, defaultAvatar, categoryOrder) {
        container.innerHTML = '';

        if (!members || members.length === 0) {
            const bar = document.getElementById('memberFilterBar');
            if (bar) bar.innerHTML = '';
            const empty = document.createElement('div');
            empty.className = 'member-status-box';
            empty.textContent = 'ยังไม่มีรายชื่อสมาชิกในกลุ่มนี้';
            container.appendChild(empty);
            return;
        }

        const grouped = groupMembersByCategory(members, categoryOrder);
        ensureFilterBar(container, grouped, members.length);

        grouped.forEach(([category, list]) => {
            const section = document.createElement('section');
            section.className = 'category-section';
            section.dataset.category = category;

            const title = document.createElement('h2');
            title.className = 'category-title';

            const titleText = document.createElement('span');
            titleText.textContent = category;
            title.appendChild(titleText);

            const countBadge = document.createElement('em');
            countBadge.className = 'category-count';
            countBadge.textContent = `${list.length}`;
            title.appendChild(countBadge);

            section.appendChild(title);

            const grid = document.createElement('div');
            grid.className = 'member-grid';
            list.forEach(member => {
                grid.appendChild(createMemberCard(member, defaultAvatar));
            });

            section.appendChild(grid);
            container.appendChild(section);
        });

        ensureEmptySearchBox(container);

        requestAnimationFrame(() => {
            container.querySelectorAll('.category-title').forEach(title => {
                title.classList.add('fade-in');
            });
            container.querySelectorAll('.member-card').forEach(card => {
                card.classList.add('show');
            });
        });

        // กรณีผู้ใช้พิมพ์ค้นหาไว้ระหว่างกำลังโหลด
        filterMembers();
    }

    function filterMembers() {
        const input = document.getElementById('memberSearch');
        const filter = (input ? input.value : '').trim().toLowerCase();
        const sections = document.querySelectorAll('#membersRoot .category-section');
        let totalVisible = 0;

        sections.forEach(section => {
            const sectionCat = section.dataset.category || '';
            const catMatch = activeCategory === 'ALL' || sectionCat === activeCategory;
            const cards = section.querySelectorAll('.member-card');
            let sectionVisible = 0;

            cards.forEach(card => {
                const name = card.dataset.name || '';
                const role = card.dataset.role || '';
                const textMatch = !filter || name.includes(filter) || role.includes(filter);
                const visible = catMatch && textMatch;
                card.style.display = visible ? '' : 'none';
                if (visible) {
                    sectionVisible += 1;
                    totalVisible += 1;
                }
            });

            const countBadge = section.querySelector('.category-count');
            if (countBadge) {
                countBadge.textContent = String(sectionVisible);
            }

            section.style.display = sectionVisible > 0 ? '' : 'none';
        });

        const emptyBox = document.getElementById('memberEmptySearch');
        if (emptyBox) {
            emptyBox.style.display = (sections.length > 0 && totalVisible === 0) ? '' : 'none';
        }
    }

    function initBackToTop() {
        if (document.getElementById('backToTopBtn')) return;
        const btn = document.createElement('button');
        btn.id = 'backToTopBtn';
        btn.type = 'button';
        btn.className = 'back-to-top-btn';
        btn.title = 'กลับขึ้นด้านบน';
        btn.setAttribute('aria-label', 'กลับขึ้นด้านบน');
        btn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
        document.body.appendChild(btn);

        const toggleBtn = () => {
            btn.classList.toggle('visible', window.scrollY > 320);
        };
        window.addEventListener('scroll', toggleBtn, { passive: true });
        btn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        toggleBtn();
    }

    function startSnowfall() {
        function createSnowflake() {
            const flake = document.createElement('div');
            flake.classList.add('snow-flake');
            const size = (Math.random() * 3 + 2) + 'px';
            flake.style.width = size;
            flake.style.height = size;
            flake.style.left = Math.random() * 100 + 'vw';
            flake.style.position = 'fixed';
            flake.style.top = '-10px';
            flake.style.backgroundColor = 'white';
            flake.style.borderRadius = '50%';
            flake.style.opacity = String(Math.random());
            flake.style.zIndex = '9999';
            flake.style.pointerEvents = 'none';

            const duration = Math.random() * 5 + 3;
            flake.animate([
                { transform: 'translateY(0)' },
                { transform: 'translateY(100vh)' }
            ], {
                duration: duration * 1000,
                iterations: 1
            });

            document.body.appendChild(flake);
            setTimeout(() => flake.remove(), duration * 1000);
        }
        setInterval(createSnowflake, 100);
    }

    async function init() {
        const root = document.getElementById('membersRoot');
        const queryClan = new URLSearchParams(window.location.search).get('clan');
        const clanKey = (document.body.dataset.clan || queryClan || '').trim().toLowerCase();
        if (!root || !clanKey) {
            if (root) {
                root.innerHTML = '<div class="member-status-box member-status-error">ไม่พบรหัสสังกัดที่ต้องการแสดงผล</div>';
            }
            return;
        }

        const isAllMode = clanKey === 'all';
        window.filterMembers = filterMembers;

        const searchInput = document.getElementById('memberSearch');
        if (searchInput) {
            searchInput.placeholder = 'ค้นหาชื่อสมาชิก หรือตำแหน่ง...';
            searchInput.addEventListener('input', filterMembers);
        }

        initBackToTop();
        startSnowfall();

        try {
            if (!app.isSupabaseConfigured()) {
                throw new Error('Supabase is not configured');
            }
            const client = app.getClient();
            let membersQuery = client
                .from('members')
                .select('id, clan, clans, category, role_key, role_label, name, avatar_url, facebook_url, sort_order, created_at');

            if (!isAllMode) {
                membersQuery = membersQuery.contains('clans', [clanKey]);
            }

            const [membersRes, categoriesRes, clansRes] = await Promise.all([
                membersQuery
                    .order('sort_order', { ascending: true })
                    .order('created_at', { ascending: true }),
                client
                    .from('categories')
                    .select('name, sort_order')
                    .order('sort_order', { ascending: true })
                    .order('created_at', { ascending: true }),
                client
                    .from('clans')
                    .select('key, label, default_avatar')
            ]);

            if (membersRes.error) throw membersRes.error;

            const allClansList = (!clansRes.error && Array.isArray(clansRes.data)) ? clansRes.data : [];
            clanLabelMap = {};
            allClansList.forEach(c => {
                if (c.key) clanLabelMap[c.key.toLowerCase()] = c.label || c.key;
            });

            const fallbackClan = app.CLANS[clanKey] || {
                label: isAllMode ? 'All Members' : clanKey,
                defaultAvatar: app.DEFAULT_VERDRA_AVATAR
            };
            const clanInfo = !isAllMode ? allClansList.find(c => c.key === clanKey) : null;
            const clanLabel = isAllMode ? 'All Members' : ((clanInfo && clanInfo.label) || fallbackClan.label);
            const defaultAvatar = app.sanitizeUrl(clanInfo && clanInfo.default_avatar) || fallbackClan.defaultAvatar || app.DEFAULT_VERDRA_AVATAR;

            const subtitleEl = document.getElementById('clanSubtitle') || document.querySelector('.subtitle');
            if (subtitleEl) subtitleEl.textContent = clanLabel;
            document.title = `Member List - ${clanLabel}`;

            const categoryOrder = (!categoriesRes.error && categoriesRes.data)
                ? categoriesRes.data.map(c => c.name)
                : app.CATEGORY_ORDER;
            renderMembers(root, membersRes.data || [], defaultAvatar, categoryOrder);
        } catch (err) {
            console.error('Failed to load members:', err);
            root.innerHTML = '<div class="member-status-box member-status-error">โหลดข้อมูลสมาชิกไม่สำเร็จ กรุณาลองรีเฟรชใหม่อีกครั้ง</div>';
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
