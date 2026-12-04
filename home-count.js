/**
 * อัปเดตตัวเลข LIST ALL (...) บนหน้าแรกจากฐานข้อมูลจริง
 */
(function () {
    const app = window.VerdraApp;

    async function updateTotalCount() {
        const el = document.querySelector('.list-text');
        if (!el || !app) return;

        try {
            if (!app.isSupabaseConfigured()) return;
            const client = app.getClient();
            const res = await client
                .from('members')
                .select('id', { count: 'exact', head: true });
            if (!res.error && typeof res.count === 'number') {
                el.textContent = `LIST ALL (${res.count})`;
            }
        } catch (err) {
            console.warn('Unable to refresh member count:', err);
        }
    }

    document.addEventListener('DOMContentLoaded', updateTotalCount);
})();
