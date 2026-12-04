/**
 * อัปเดตตัวเลข LIST ALL (...) และปุ่มสังกัดบนหน้าแรกจากฐานข้อมูลจริง
 */
(function () {
    const app = window.VerdraApp;

    function getClanHref(clan) {
        if (clan.page_href && clan.page_href.trim()) {
            return clan.page_href.trim();
        }
        const fallback = app.CLANS[clan.key];
        if (fallback && fallback.page) return fallback.page;
        return `clan.html?clan=${encodeURIComponent(clan.key)}`;
    }

    async function updateHome() {
        const countEl = document.querySelector('.list-text');
        const btnWrap = document.querySelector('.center-btn');
        if (!app || !app.isSupabaseConfigured()) return;

        try {
            const client = app.getClient();
            const [countRes, clansRes] = await Promise.all([
                client.from('members').select('id', { count: 'exact', head: true }),
                client
                    .from('clans')
                    .select('key, label, page_href, show_on_home, sort_order')
                    .eq('show_on_home', true)
                    .order('sort_order', { ascending: true })
                    .order('created_at', { ascending: true })
            ]);

            if (countEl && !countRes.error && typeof countRes.count === 'number') {
                countEl.textContent = `LIST ALL (${countRes.count})`;
            }

            if (btnWrap && !clansRes.error && Array.isArray(clansRes.data)) {
                btnWrap.innerHTML = '';
                clansRes.data.forEach(clan => {
                    const a = document.createElement('a');
                    a.href = getClanHref(clan);
                    a.className = 'btn btn-cloudcus';
                    a.textContent = (clan.label || clan.key || '').toUpperCase();
                    btnWrap.appendChild(a);
                });
            }
        } catch (err) {
            console.warn('Unable to refresh home data:', err);
        }
    }

    document.addEventListener('DOMContentLoaded', updateHome);
})();
