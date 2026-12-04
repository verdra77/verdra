/**
 * ป้องกันการคลิกขวาและคีย์ลัดดูซอร์สโค้ดเบื้องต้น (F12, Ctrl+U, Ctrl+Shift+I/J/C)
 * หมายเหตุ: อนุญาตให้คลิกขวาในช่องกรอกข้อความ (input/textarea) เพื่อให้ผู้ใช้ยังวางคำค้นหาได้ปกติ
 */
(function () {
    document.addEventListener('contextmenu', function (e) {
        const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea') return;
        e.preventDefault();
    });

    document.addEventListener('keydown', function (e) {
        const key = (e.key || '').toUpperCase();
        const ctrlOrCmd = e.ctrlKey || e.metaKey;

        // F12
        if (key === 'F12') {
            e.preventDefault();
            return;
        }

        // Ctrl+Shift+I / J / C หรือ Cmd+Option+I / J / C (Mac)
        if ((ctrlOrCmd && e.shiftKey && (key === 'I' || key === 'J' || key === 'C')) ||
            (e.metaKey && e.altKey && (key === 'I' || key === 'J' || key === 'C'))) {
            e.preventDefault();
            return;
        }

        // Ctrl+U (View Source) และ Ctrl+S (Save Page)
        if (ctrlOrCmd && (key === 'U' || key === 'S')) {
            e.preventDefault();
        }
    });
})();
