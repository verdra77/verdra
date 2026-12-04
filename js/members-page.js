/**
 * โหลดและแสดงผลรายชื่อสมาชิกแบบไดนามิกสำหรับหน้า Member.html, memberr.html, memberrr.html, memberrrr.html
 */
(function () {
    const app = window.VerdraApp;

    function createMemberCard(member, clanDefaultAvatar) {
        const card = document.createElement('div');
        card.className = 'member-card';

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

    function groupMembersByCategory(members) {
        const map = new Map();
        members.forEach(member => {
            const cat = (member.category || 'MEMBERS').trim();
            if (!map.has(cat)) map.set(cat, []);
            map.get(cat).push(member);
        });

        const ordered = [];
        app.CATEGORY_ORDER.forEach(cat => {
            if (map.has(cat)) {
                ordered.push([cat, map.get(cat)]);
                map.delete(cat);
            }
        });
        // เผื่อมีหมวดหมู่ที่แอดมินตั้งชื่อเพิ่มเติมในอนาคต
        map.forEach((list, cat) => ordered.push([cat, list]));
        return ordered;
    }

    function renderMembers(container, members, clanKey) {
        container.innerHTML = '';

        if (!members || members.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'member-status-box';
            empty.textContent = 'ยังไม่มีรายชื่อสมาชิกในกลุ่มนี้';
            container.appendChild(empty);
            return;
        }

        const clanMeta = app.CLANS[clanKey] || { defaultAvatar: '' };
        const grouped = groupMembersByCategory(members);

        grouped.forEach(([category, list]) => {
            const section = document.createElement('section');
            section.className = 'category-section';

            const title = document.createElement('h2');
            title.className = 'category-title';
            title.textContent = category;
            section.appendChild(title);

            const grid = document.createElement('div');
            grid.className = 'member-grid';
            list.forEach(member => {
                grid.appendChild(createMemberCard(member, clanMeta.defaultAvatar));
            });

            section.appendChild(grid);
            container.appendChild(section);
        });

        requestAnimationFrame(() => {
            container.querySelectorAll('.category-title').forEach(title => {
                title.classList.add('fade-in');
            });
            container.querySelectorAll('.member-card').forEach(card => {
                card.classList.add('show');
            });
        });

        // กรณีผู้ใช้พิมพ์ค้นหาไว้ระหว่างกำลังโหลด
        if (typeof window.filterMembers === 'function') {
            window.filterMembers();
        }
    }

    function filterMembers() {
        const input = document.getElementById('memberSearch');
        const filter = (input ? input.value : '').trim().toLowerCase();
        const sections = document.querySelectorAll('#membersRoot .category-section');

        sections.forEach(section => {
            const cards = section.querySelectorAll('.member-card');
            let hasMatch = false;

            cards.forEach(card => {
                const nameEl = card.querySelector('h3');
                const name = (nameEl ? nameEl.textContent : '').toLowerCase();
                if (!filter || name.includes(filter)) {
                    card.style.display = '';
                    hasMatch = true;
                } else {
                    card.style.display = 'none';
                }
            });

            section.style.display = (!filter || hasMatch) ? '' : 'none';
        });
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
        const clanKey = document.body.dataset.clan;
        if (!root || !clanKey) return;

        window.filterMembers = filterMembers;

        const searchInput = document.getElementById('memberSearch');
        if (searchInput) {
            searchInput.addEventListener('input', filterMembers);
        }

        startSnowfall();

        try {
            if (!app.isSupabaseConfigured()) {
                throw new Error('Supabase is not configured');
            }
            const client = app.getClient();
            const { data, error } = await client
                .from('members')
                .select('id, clan, category, role_key, role_label, name, avatar_url, facebook_url, sort_order, created_at')
                .eq('clan', clanKey)
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: true });

            if (error) throw error;
            renderMembers(root, data || [], clanKey);
        } catch (err) {
            console.error('Failed to load members:', err);
            root.innerHTML = '<div class="member-status-box member-status-error">โหลดข้อมูลสมาชิกไม่สำเร็จ กรุณาลองรีเฟรชใหม่อีกครั้ง</div>';
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
