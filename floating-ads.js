
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://zfxxvxoysxfmpyywtwpv.supabase.co';
const SUPABASE_KEY = 'sb_publishable_d9ZgOp940F-MWJPXR-10IQ_mY1ZdxUp';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function isAdValid(ad) {
    if (ad.active !== true || ad.status !== 'published') return false;

    const now = new Date();

    if (ad.start_at) {
        const start = new Date(ad.start_at);
        if (/^\d{4}-\d{2}-\d{2}$/.test(ad.start_at)) {
            start.setHours(0, 0, 0, 0);
        }
        if (now < start) return false;
    }

    if (ad.end_at) {
        let end = new Date(ad.end_at);
        if (/^\d{4}-\d{2}-\d{2}$/.test(ad.end_at)) {
            end.setHours(23, 59, 59, 999);
        }
        if (now > end) return false;
    }

    return true;
}

function addStyles() {
    if (document.getElementById('floating-ad-styles')) return;

    const style = document.createElement('style');
    style.id = 'floating-ad-styles';

    style.textContent = `
        #site-floating-ad {
            position: fixed;
            z-index: 99999;
            right: 22px;
            bottom: 22px;
            width: min(360px, calc(100vw - 30px));
            max-height: 45vh;
            overflow: hidden;
            background: #101827;
            border: 1px solid rgba(215,173,85,.7);
            border-radius: 16px;
            box-shadow: 0 12px 38px rgba(0,0,0,.4);
            direction: rtl;
            color: white;
            animation: floatingAdIn .25s ease;
        }

        #site-floating-ad .floating-ad-close {
            position: absolute;
            top: 8px;
            right: 8px;
            z-index: 5;
            width: 36px;
            height: 36px;
            border: 1px solid white;
            border-radius: 50%;
            background: rgba(0,0,0,.8);
            color: white;
            font-size: 25px;
            cursor: pointer;
        }

        #site-floating-ad .floating-ad-link {
            display: block;
            color: inherit;
            text-decoration: none;
        }

        #site-floating-ad .floating-ad-image {
            display: block;
            width: 100%;
            max-height: 38vh;
            object-fit: contain;
            background: #0b1322;
        }

        #site-floating-ad .floating-ad-copy {
            padding: 10px 13px;
            font-family: Tahoma, Arial, sans-serif;
            line-height: 1.6;
        }

        #site-floating-ad h3 {
            margin: 0 0 5px;
            color: #f0cf83;
            font-size: 16px;
        }

        #site-floating-ad p {
            margin: 0;
            color: #e2e8f0;
            font-size: 13px;
        }

        @keyframes floatingAdIn {
            from { opacity: 0; transform: translateY(15px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @media (max-width: 1024px) {
            #site-floating-ad {
                width: min(380px, calc(100vw - 30px));
                max-height: 38vh;
            }
        }

        @media (max-width: 680px) {
            #site-floating-ad {
                right: 12px;
                left: 12px;
                bottom: 10px;
                width: auto;
                max-height: 31vh;
            }

            #site-floating-ad .floating-ad-image {
                max-height: 24vh;
            }

            #site-floating-ad .floating-ad-copy {
                padding: 7px 10px;
            }

            #site-floating-ad h3 { font-size: 14px; }
            #site-floating-ad p { font-size: 12px; }
        }
    `;

    document.head.appendChild(style);
}

function renderFloatingAd(ad) {
    const dismissedKey = 'site-floating-ad-dismissed-' + ad.id;

    try {
        if (sessionStorage.getItem(dismissedKey) === '1') {
            console.log('الإعلان العائم تم إغلاقه في هذه الجلسة.');
            return;
        }
    } catch (e) {}

    if (document.getElementById('site-floating-ad')) return;

    addStyles();

    const box = document.createElement('aside');
    box.id = 'site-floating-ad';
    box.setAttribute('aria-label', 'إعلان عائم');

    const close = document.createElement('button');
    close.className = 'floating-ad-close';
    close.type = 'button';
    close.textContent = '×';
    close.setAttribute('aria-label', 'إغلاق الإعلان');

    close.addEventListener('click', () => {
        try {
            sessionStorage.setItem(dismissedKey, '1');
        } catch (e) {}
        box.remove();
    });

    box.appendChild(close);

    const wrapper = document.createElement(ad.link_url ? 'a' : 'div');
    wrapper.className = 'floating-ad-link';

    if (ad.link_url) {
        wrapper.href = ad.link_url;
        wrapper.target = '_blank';
        wrapper.rel = 'noopener noreferrer';
    }

    if (ad.image_url) {
        const image = document.createElement('img');
        image.className = 'floating-ad-image';
        image.src = ad.image_url;
        image.alt = ad.title || 'إعلان';
        wrapper.appendChild(image);
    }

    if (ad.title || ad.description) {
        const copy = document.createElement('div');
        copy.className = 'floating-ad-copy';

        if (ad.title) {
            const title = document.createElement('h3');
            title.textContent = ad.title;
            copy.appendChild(title);
        }

        if (ad.description) {
            const description = document.createElement('p');
            description.textContent = ad.description;
            copy.appendChild(description);
        }

        wrapper.appendChild(copy);
    }

    box.appendChild(wrapper);
    document.body.appendChild(box);

    console.log('تم عرض الإعلان العائم:', ad.title);
}

async function loadFloatingAd() {
    console.log('بدأ تحميل الإعلان العائم...');

    try {
        const { data, error } = await supabase
            .from('ads')
            .select('id,title,description,image_url,link_url,placement,status,active,start_at,end_at')
            .eq('placement', 'floating')
            .eq('active', true)
            .eq('status', 'published');

        if (error) throw error;

        console.log('الإعلانات العائمة المسترجعة:', data);

        const ad = (data || []).find(isAdValid);

        if (!ad) {
            console.warn('لم يتم العثور على إعلان عائم مستوفٍ للشروط.');
            return;
        }

        renderFloatingAd(ad);

    } catch (error) {
        console.error('خطأ تحميل الإعلان العائم:', error);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadFloatingAd);
} else {
    loadFloatingAd();
}
