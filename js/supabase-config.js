/**
 * ตั้งค่าการเชื่อมต่อ Supabase สำหรับโปรเจกต์ Verdra
 * นำค่า Project URL และ anon public key จาก Supabase Dashboard -> Project Settings -> API
 * มาใส่แทนข้อความ YOUR_SUPABASE_URL และ YOUR_SUPABASE_ANON_KEY
 */
window.VERDRA_CONFIG = {
    SUPABASE_URL: 'https://xmgwbdgtkovpxmztyohx.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_n3H0WFjZw0fer_GPwojVlA_2D8scqh7'
};

(function () {
    const DEFAULT_VERDRA_AVATAR = 'https://img1.pic.in.th/images/384096778_346481414576383_4844154860616921281_n.jpg';
    const DEFAULT_STEPUP_AVATAR = 'https://img5.pic.in.th/file/secure-sv1/assd4edcc70155b8ac94.png';

    const CLANS = {
        cloudcus: { key: 'cloudcus', label: 'Cloudcus', page: 'Member.html', defaultAvatar: DEFAULT_VERDRA_AVATAR },
        verdra: { key: 'verdra', label: 'Verdra', page: 'memberr.html', defaultAvatar: DEFAULT_VERDRA_AVATAR },
        soyvegan: { key: 'soyvegan', label: 'Soyvegan', page: 'memberrr.html', defaultAvatar: DEFAULT_VERDRA_AVATAR },
        stepup: { key: 'stepup', label: 'StepUp', page: 'memberrrr.html', defaultAvatar: DEFAULT_STEPUP_AVATAR }
    };

    const CATEGORY_ORDER = [
        'FOUNDER',
        'LEADERS',
        'MEMBERS',
        'MEMBER ROLEPLAY',
        'MEMBER ESPORTS'
    ];

    const ROLES = {
        founder: { key: 'founder', label: 'Founder' },
        leader: { key: 'leader', label: 'Leader' },
        support: { key: 'support', label: 'Support' },
        member: { key: 'member', label: 'Member' },
        rp: { key: 'rp', label: 'Member Roleplay' }
    };

    let clientInstance = null;

    function isSupabaseConfigured() {
        const cfg = window.VERDRA_CONFIG || {};
        return (
            typeof cfg.SUPABASE_URL === 'string' &&
            cfg.SUPABASE_URL.startsWith('https://') &&
            !cfg.SUPABASE_URL.includes('YOUR_SUPABASE') &&
            typeof cfg.SUPABASE_ANON_KEY === 'string' &&
            cfg.SUPABASE_ANON_KEY.length > 20 &&
            !cfg.SUPABASE_ANON_KEY.includes('YOUR_SUPABASE')
        );
    }

    function getClient() {
        if (!isSupabaseConfigured()) return null;
        if (!window.supabase || typeof window.supabase.createClient !== 'function') {
            throw new Error('Supabase JS library failed to load.');
        }
        if (!clientInstance) {
            clientInstance = window.supabase.createClient(
                window.VERDRA_CONFIG.SUPABASE_URL.trim(),
                window.VERDRA_CONFIG.SUPABASE_ANON_KEY.trim()
            );
        }
        return clientInstance;
    }

    function sanitizeUrl(rawUrl) {
        if (!rawUrl || typeof rawUrl !== 'string') return '';
        const trimmed = rawUrl.trim();
        if (!trimmed) return '';
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
                return parsed.href;
            }
        } catch (_) {
            return '';
        }
        return '';
    }

    window.VerdraApp = {
        DEFAULT_VERDRA_AVATAR,
        CLANS,
        CATEGORY_ORDER,
        ROLES,
        isSupabaseConfigured,
        getClient,
        sanitizeUrl
    };
})();
