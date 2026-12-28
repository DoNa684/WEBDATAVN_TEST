// Trang thiết kế /admin/pagedesign: dựng GrapesJS, lưu nháp, xuất bản và mở lại bản cũ qua /api/admin.

import vi from '../lib/grapesjs/vi.js';
import { registerComponents } from './components.js';
import { createBlocks, homeTemplate, subPageTemplate } from './blocks.js';

const $ = id => document.getElementById(id);
const root = $('designer');
const antiforgeryToken = root.querySelector('input[name="__RequestVerificationToken"]').value;
const titleInput = $('designer-page-title');
const descriptionInput = $('designer-page-description');
const slugInput = $('designer-page-slug'); // Trang chủ không có ô này vì luôn ở địa chỉ gốc.
const isHome = !slugInput;
const pageApi = `/pages/${root.dataset.pageId}`;

// Dùng đường dẫn tuyệt đối vì khung thiết kế và cửa sổ xem thử là những tài liệu riêng.
const siteCss = new URL(root.dataset.siteCss, document.baseURI).href;
const siteJs = new URL(root.dataset.siteJs, document.baseURI).href;

let revision = 0;
let ready = false;
let dirty = false;
let busy = false;

// ---- Gọi máy chủ ----

const messages = {
    401: 'Phiên đăng nhập đã hết. Hãy đăng nhập lại ở tab khác rồi bấm lưu lần nữa.',
    404: 'Không tìm thấy trang này, có thể trang đã bị xóa.',
    409: 'Trang đã được lưu từ cửa sổ khác. Hãy tải lại trang để lấy bản mới, thay đổi ở cửa sổ này sẽ mất.'
};

async function api(path, method = 'GET', body) {
    const response = await fetch(`/api/admin${path}`, {
        method,
        headers: { 'Content-Type': 'application/json', RequestVerificationToken: antiforgeryToken },
        body: body && JSON.stringify(body)
    });
    if (!response.ok) {
        const detail = response.status === 400 && (await response.json().catch(() => null))?.detail;
        throw new Error(detail || messages[response.status] || `Máy chủ báo lỗi ${response.status}. Hãy thử lại.`);
    }
    return response.json();
}

function setStatus(text, kind = '') {
    $('designer-status').textContent = text;
    $('designer-status').dataset.kind = kind;
}

function setDirty(value) {
    dirty = value;
    if (value) {
        setStatus('Có thay đổi chưa lưu');
    }
}

// Chạy một việc với máy chủ, báo tiến trình và khóa nút để không bấm hai lần.
async function run(startText, action) {
    if (busy) {
        return;
    }
    busy = true;
    $('designer-save').disabled = $('designer-publish').disabled = true;
    setStatus(startText);
    try {
        setStatus(await action());
    } catch (error) {
        setStatus(error instanceof TypeError ? 'Không kết nối được máy chủ. Hãy thử lại.' : error.message, 'error');
    } finally {
        busy = false;
        $('designer-save').disabled = $('designer-publish').disabled = !ready;
    }
}

// ---- Trình kéo thả ----

// "extend" lấy sẵn loại ô nhập của GrapesJS: ô số có đơn vị, bảng màu, danh sách chọn...
const prop = (property, label, extra = {}) => ({ extend: property, label, ...extra });
// "detached" lưu từng cạnh riêng, để chỉnh một cạnh không làm mất khoảng cách có sẵn của các cạnh kia.
const sides = (property, label) => prop(property, label, { detached: true });
const themeColor = (property, label, value) => ({ property, label, type: 'color', default: value, toRequire: true });

const editor = window.grapesjs.init({
    container: '#designer-canvas',
    height: '100%',
    storageManager: false,
    // Không gọi ra máy chủ bên ngoài.
    cssIcons: '',
    telemetry: false,
    panels: { defaults: [] },
    i18n: { locale: 'vi', detectLocale: false, messages: { vi } },
    parser: { textTags: ['br', 'b', 'i', 'u', 'a', 'ul', 'ol', 'em', 'strong'] },
    canvas: { styles: [siteCss, new URL('canvas.css', import.meta.url).href] },
    // Chỉnh kiểu dáng chỉ áp dụng cho thành phần đang chọn, không lan sang thành phần cùng loại.
    selectorManager: { componentFirst: true },
    deviceManager: {
        default: 'desktop',
        devices: [
            { id: 'desktop', name: 'Máy tính', width: '' },
            { id: 'tablet', name: 'Máy tính bảng', width: '770px', widthMedia: '900px' },
            { id: 'mobilePortrait', name: 'Điện thoại', width: '375px', widthMedia: '560px' }
        ]
    },
    blockManager: { appendTo: '#designer-blocks', blocks: createBlocks(isHome) },
    layerManager: { appendTo: '#designer-layers' },
    traitManager: { appendTo: '#designer-traits' },
    styleManager: {
        appendTo: '#designer-styles',
        sectors: [
            {
                id: 'theme', name: 'Màu thương hiệu',
                properties: [
                    themeColor('--dv-primary', 'Màu chính', '#0669dd'),
                    themeColor('--dv-ink', 'Màu chữ', '#10284c'),
                    themeColor('--dv-muted', 'Màu chữ phụ', '#516680'),
                    themeColor('--dv-soft', 'Nền xanh nhạt', '#f5f9fe'),
                    themeColor('--dv-dark', 'Nền xanh đậm', '#0c305d')
                ]
            },
            {
                id: 'text', name: 'Chữ',
                properties: [
                    prop('font-size', 'Cỡ chữ'), prop('font-weight', 'Độ đậm'), prop('color', 'Màu chữ'),
                    prop('text-align', 'Căn chữ', {
                        options: [{ id: 'left', label: 'Trái' }, { id: 'center', label: 'Giữa' }, { id: 'right', label: 'Phải' }, { id: 'justify', label: 'Đều' }]
                    }), prop('line-height', 'Giãn dòng'), prop('letter-spacing', 'Giãn chữ')
                ]
            },
            {
                id: 'size', name: 'Kích thước và khoảng cách', open: false,
                properties: [
                    prop('width', 'Rộng'), prop('max-width', 'Rộng tối đa'), prop('height', 'Cao'), prop('min-height', 'Cao tối thiểu'),
                    sides('padding', 'Khoảng đệm bên trong'), sides('margin', 'Khoảng cách bên ngoài')
                ]
            },
            {
                id: 'decoration', name: 'Nền và viền', open: false,
                properties: [
                    prop('background-color', 'Màu nền'), prop('background', 'Ảnh nền'), prop('border', 'Viền'),
                    sides('border-radius', 'Bo góc'), prop('box-shadow', 'Đổ bóng'), prop('opacity', 'Độ mờ')
                ]
            },
            {
                id: 'layout', name: 'Sắp xếp', open: false,
                properties: [
                    prop('display', 'Kiểu hiển thị'), prop('flex-direction', 'Hướng xếp'), prop('justify-content', 'Căn ngang'),
                    prop('align-items', 'Căn dọc'), prop('gap', 'Khoảng cách giữa các mục', { extend: 'row-gap', property: 'gap' })
                ]
            }
        ]
    },
    assetManager: {
        upload: '/api/admin/images',
        uploadName: 'files',
        headers: { RequestVerificationToken: antiforgeryToken },
        autoAdd: true,
        embedAsBase64: false
    },
    plugins: [registerComponents]
});

editor.RichTextEditor.add('dv-accent', {
    icon: '<b style="color:#0669dd">A</b>',
    attributes: { title: 'Tô màu nhấn' },
    result: rte => rte.selection().toString() && rte.insertHTML(`<em>${rte.selection()}</em>`)
});

// Khung thiết kế mang cùng class với phần bao ngoài của trang công khai để nhận đúng site.css.
editor.on('canvas:frame:load:body', ({ window: frame }) => frame.document.body.classList.add('dv-site'));

editor.on('update', () => ready && setDirty(true));
editor.on('asset:upload:error', error => {
    let detail;
    try {
        detail = JSON.parse(error?.message ?? error).detail;
    } catch { /* Máy chủ không trả về JSON thì dùng câu mặc định. */ }
    setStatus(detail ?? 'Không tải được ảnh lên.', 'error');
});

// Trang mới bắt đầu bằng trang mẫu.
function loadTemplate() {
    if (isHome) {
        editor.setComponents(homeTemplate.html());
        setPageInfo(homeTemplate);
    } else {
        const title = document.createElement('i');
        title.textContent = titleInput.value;
        editor.setComponents(subPageTemplate.html(title.innerHTML));
    }
    editor.setStyle('');
}

function loadDesign(page) {
    editor.loadProjectData(page.design);
    setPageInfo(page);
}

function setPageInfo({ title, description }) {
    titleInput.value = title;
    descriptionInput.value = description;
    showTitle();
}

function showTitle() {
    $('designer-title').textContent = $('designer-title').title = titleInput.value;
}

function render() {
    const wrapper = editor.getWrapper();
    return {
        html: `<div id="${wrapper.getId()}" class="dv-site">${wrapper.getInnerHTML()}</div>`,
        css: editor.getCss({ avoidProtected: true })
    };
}

// ---- Lưu và xuất bản ----

async function send(path, method) {
    // Bỏ cờ trước khi gửi, để thay đổi trong lúc đang gửi vẫn được tính là chưa lưu.
    dirty = false;
    try {
        ({ revision } = await api(path, method, {
            design: editor.getProjectData(),
            revision,
            slug: slugInput?.value,
            title: titleInput.value,
            description: descriptionInput.value,
            ...render()
        }));
    } catch (error) {
        dirty = true;
        throw error;
    }
}

const now = () => new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

const save = () => ready && run('Đang lưu…', async () => {
    await send(pageApi, 'PUT');
    return dirty ? 'Có thay đổi chưa lưu' : `Đã lưu nháp lúc ${now()}`;
});

const publish = () => {
    const address = isHome ? 'trang chủ' : `địa chỉ /${slugInput.value}`;
    if (!confirm(`Đưa thiết kế này lên ${address}? Khách truy cập sẽ thấy ngay.`)) {
        return;
    }
    run('Đang xuất bản…', async () => {
        await send(`${pageApi}/publish`, 'POST');
        return dirty ? 'Có thay đổi chưa lưu' : `Đã xuất bản lúc ${now()}`;
    });
};

function preview() {
    const { html, css } = render();
    const page = window.open('', 'dv-preview');
    page.document.open();
    page.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1"><title>Xem thử</title>
        <link rel="stylesheet" href="${siteCss}"><style>${css}</style>
        <script type="module" src="${siteJs}"><\/script></head><body data-xem-thu>${html}</body></html>`);
    page.document.close();
    page.focus();
}

async function showVersions() {
    await run('Đang tải danh sách…', async () => {
        const versions = await api(`${pageApi}/versions`);
        const list = $('designer-version-list');
        list.replaceChildren(...versions.map(version => {
            const item = document.createElement('li');
            const text = document.createElement('span');
            text.textContent = `${new Date(version.publishedAt).toLocaleString('vi-VN')} · ${version.publishedBy ?? ''}`;
            const open = document.createElement('button');
            open.type = 'button';
            open.className = 'designer-button';
            open.textContent = 'Mở lại';
            open.addEventListener('click', () => reopen(version.id));
            item.append(text, open);
            return item;
        }));
        if (!versions.length) {
            list.textContent = 'Chưa xuất bản lần nào.';
        }
        $('designer-versions').showModal();
        return dirty ? 'Có thay đổi chưa lưu' : '';
    });
}

async function reopen(id) {
    if (dirty && !confirm('Thay đổi chưa lưu sẽ mất. Vẫn mở bản này?')) {
        return;
    }
    $('designer-versions').close();
    await run('Đang mở…', async () => {
        loadDesign(await api(`${pageApi}/versions/${id}`));
        dirty = true;
        return 'Đã mở bản cũ, chưa lưu';
    });
}

// ---- Nút bấm ----

$('designer-save').addEventListener('click', save);
$('designer-publish').addEventListener('click', publish);
$('designer-preview').addEventListener('click', preview);
$('designer-history').addEventListener('click', showVersions);
$('designer-theme').addEventListener('click', () => {
    editor.select(editor.getWrapper());
    root.querySelector('[data-panel="designer-styles"]').click();
});
$('designer-template').addEventListener('click', () => {
    if (confirm('Thay toàn bộ nội dung đang thiết kế bằng trang mẫu? Bạn có thể bấm Hoàn tác để quay lại.')) {
        loadTemplate();
    }
});
titleInput.addEventListener('input', () => {
    setDirty(true);
    showTitle();
});
slugInput?.addEventListener('input', () => setDirty(true));
descriptionInput.addEventListener('input', () => setDirty(true));

const press = (buttons, active) => buttons.forEach(button => {
    button.classList.toggle('is-on', button === active);
    button.setAttribute('aria-pressed', button === active);
});

const deviceButtons = root.querySelectorAll('[data-device]');
deviceButtons.forEach(button => button.addEventListener('click', () => {
    editor.setDevice(button.dataset.device);
    press(deviceButtons, button);
}));

root.querySelectorAll('[data-command]').forEach(button =>
    button.addEventListener('click', () => editor.runCommand(button.dataset.command)));

root.querySelectorAll('.designer-tabs').forEach(tabs => {
    const buttons = tabs.querySelectorAll('button');
    buttons.forEach(button => button.addEventListener('click', () => {
        press(buttons, button);
        buttons.forEach(other => { $(other.dataset.panel).hidden = other !== button; });
    }));
});

const saveShortcut = event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        save();
    }
};
document.addEventListener('keydown', saveShortcut);
editor.on('canvas:frame:load:body', ({ window: frame }) => {
    frame.document.addEventListener('keydown', saveShortcut);
    // Trong thẻ summary, trình duyệt coi phím cách là đóng mở câu hỏi nên không gõ được dấu cách.
    frame.document.addEventListener('keydown', event => {
        if (event.key === ' ' && event.target.isContentEditable && event.target.closest('summary')) {
            event.preventDefault();
            frame.document.execCommand('insertText', false, ' ');
        }
    });
});

window.addEventListener('beforeunload', event => dirty && event.preventDefault());

// ---- Mở trang ----

editor.onReady(() => run('Đang tải…', async () => {
    const [page, images] = await Promise.all([api(pageApi), api('/images')]);
    editor.AssetManager.add(images);
    revision = page.revision;
    if (page.design) {
        loadDesign(page);
    } else {
        setPageInfo(page);
        loadTemplate();
    }
    editor.UndoManager.clear();
    // GrapesJS báo "update" trễ một nhịp sau khi nạp, chờ qua nhịp đó rồi mới tính là người dùng sửa.
    await new Promise(resolve => setTimeout(resolve, 300));
    ready = true;
    return page.design ? 'Đã mở bản nháp' : 'Đang dùng trang mẫu, chưa lưu';
}));
