/**
 * ป้องกันการดูซอร์สโค้ดและเปิด Developer Tools เบื้องต้น
 * หมายเหตุ: อนุญาตให้คลิกขวา/พิมพ์/คัดลอก/วางในช่องกรอกข้อความ (input, textarea, contenteditable) ได้ตามปกติ
 */
(function () {
    const isEditable = (target) => {
        if (!target) return false;
        const el = target.nodeType === 3 ? target.parentElement : target;
        if (!el || el.nodeType !== 1) return false;
        const tag = el.tagName ? el.tagName.toLowerCase() : '';
        return tag === 'input' || tag === 'textarea' || el.isContentEditable;
    };

    const blockOutsideEditable = (e) => {
        if (isEditable(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
    };

    // ป้องกันคลิกขวา (Inspect / View Source) และการลากองค์ประกอบหน้าเว็บไปบันทึก
    window.addEventListener('contextmenu', blockOutsideEditable, true);
    window.addEventListener('dragstart', blockOutsideEditable, true);

    // ป้องกันคีย์ลัดดูซอร์สโค้ดและเปิด DevTools (ใช้ e.code ด้วยเพื่อกันกรณีเปิดแป้นพิมพ์ภาษาไทย)
    window.addEventListener('keydown', function (e) {
        const key = (e.key || '').toUpperCase();
        const code = e.code || '';
        const ctrlOrCmd = e.ctrlKey || e.metaKey;
        const matchKey = (letter) => key === letter || code === ('Key' + letter);

        // F12 และคีย์ลัด DevTools ของ Firefox (Shift+F5 / F7 / F9)
        if (
            key === 'F12' || code === 'F12' ||
            (e.shiftKey && (
                key === 'F5' || code === 'F5' ||
                key === 'F7' || code === 'F7' ||
                key === 'F9' || code === 'F9'
            ))
        ) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }

        // Ctrl+Shift+I/J/C/K/E/M/S/P (Chrome, Edge, Firefox) หรือ Cmd+Option+I/J/C/K/E/U (Mac)
        if (
            (ctrlOrCmd && e.shiftKey && (
                matchKey('I') || matchKey('J') || matchKey('C') ||
                matchKey('K') || matchKey('E') || matchKey('M') ||
                matchKey('S') || matchKey('P')
            )) ||
            (e.metaKey && e.altKey && (
                matchKey('I') || matchKey('J') || matchKey('C') ||
                matchKey('K') || matchKey('E') || matchKey('U')
            ))
        ) {
            e.preventDefault();
            e.stopPropagation();
            return;
        }

        // Ctrl/Cmd + U (View Source), S (Save Page), P (Print / Save PDF)
        if (ctrlOrCmd && (matchKey('U') || matchKey('S') || matchKey('P'))) {
            e.preventDefault();
            e.stopPropagation();
        }
    }, true);

    // ป้องกันกรณีเปิด DevTools ผ่านเมนู 3 จุดของเบราว์เซอร์ (หยุดแท็บ Debugger เมื่อ DevTools เปิดอยู่)
    setInterval(function () {
        try {
            (function () {}).constructor('debugger')();
        } catch (_) {}
    }, 800);
})();
