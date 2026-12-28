// Khai báo các thành phần kéo thả được: tên hiển thị, chỗ được thả vào, và các mục trong tab "Thiết lập".
// Mỗi thành phần được nhận ra qua class trong HTML, còn hình thức nằm trong site.css.

import { icons, iconSvg } from './icons.js';

const idTrait = { name: 'id', label: 'Mã (id)', placeholder: 'vd: giai-phap' };
const linkTraits = [
    { type: 'dv-link', name: 'href', label: 'Liên kết tới' },
    {
        type: 'select', name: 'target', label: 'Mở ở',
        options: [{ id: '', label: 'Trang hiện tại' }, { id: '_blank', label: 'Tab mới' }]
    }
];
const choice = (name, label, options) => ({
    type: 'select', name, label,
    options: Object.entries(options).map(([id, text]) => ({ id, label: text }))
});

// Phần lớn của trang chỉ thả được ở tầng ngoài cùng, để không lồng khu vực vào nhau.
const topLevel = { draggable: '[data-gjs-type=wrapper]' };

// [class, tên, traits, thuộc tính khác]
const containers = [
    ['dv-topbar', 'TopBar', [idTrait], topLevel],
    ['dv-topbar-in', 'Khung TopBar'],
    ['dv-links', 'Menu liên kết'],
    ['dv-menu-btn', 'Nút menu điện thoại', [], { droppable: false }],
    ['dv-logo', 'Logo', linkTraits],
    ['dv-hero', 'Banner', [idTrait], topLevel],
    ['dv-hero-in', 'Khung banner'],
    ['dv-section', 'Khu vực', [idTrait, choice('data-nen', 'Nền', { '': 'Trắng', nhat: 'Xanh nhạt', toi: 'Xanh đậm' })], topLevel],
    ['dv-wrap', 'Khung nội dung'],
    ['dv-stack', 'Nhóm dọc', [idTrait]],
    ['dv-row', 'Hàng ngang'],
    ['dv-actions', 'Nhóm nút'],
    ['dv-cols', 'Cột', [
        choice('data-cot', 'Số cột', { 1: '1', '': '2', 3: '3', 4: '4' }),
        choice('data-can', 'Căn dọc', { '': 'Trên', giua: 'Giữa', deu: 'Cao bằng nhau' })
    ]],
    ['dv-card', 'Thẻ'],
    ['dv-mock', 'Khung minh họa'],
    ['dv-stats', 'Dải số liệu', [idTrait]],
    ['dv-stat', 'Số liệu'],
    ['dv-steps', 'Các bước'],
    ['dv-step', 'Bước'],
    ['dv-faq', 'Câu hỏi', [{ type: 'checkbox', name: 'open', label: 'Mở sẵn' }]],
    ['dv-popup', 'Popup', [idTrait], topLevel],
    ['dv-popup-in', 'Nội dung popup'],
    ['dv-popup-close', 'Nút đóng popup', [], { droppable: false }],
    ['dv-form', 'Biểu mẫu', [{ type: 'dv-link', name: 'data-xong', label: 'Gửi xong mở popup' }]],
    ['dv-field', 'Ô nhập'],
    ['dv-divider', 'Đường kẻ', [], { droppable: false }],
    ['dv-spacer', 'Khoảng trống', [], { droppable: false }],
    ['dv-footer', 'Chân trang', [idTrait], topLevel],
    ['dv-btn', 'Nút', [choice('data-kieu', 'Kiểu nút', { '': 'Nền đặc', vien: 'Có viền', chu: 'Chỉ chữ' }), ...linkTraits]]
];

const texts = [
    ['dv-text', 'Đoạn văn'],
    ['dv-label', 'Nhãn'],
    ['dv-kicker', 'Nhãn đầu mục'],
    ['dv-pill', 'Nhãn trạng thái']
];

const hasClass = name => el => !!el.classList?.contains(name);

export function registerComponents(editor) {
    registerTraits(editor);
    const { Components } = editor;

    for (const [name, label, traits = [], extra = {}] of containers) {
        Components.addType(name, {
            isComponent: hasClass(name),
            model: { defaults: { name: label, traits, ...extra } }
        });
    }

    for (const [name, label] of texts) {
        Components.addType(name, {
            extend: 'text',
            isComponent: hasClass(name),
            model: { defaults: { name: label, traits: [] } }
        });
    }

    Components.addType('dv-heading', {
        extend: 'text',
        isComponent: el => /^H[1-4]$/.test(el.tagName ?? ''),
        model: {
            defaults: {
                name: 'Tiêu đề',
                traits: [{
                    ...choice('tagName', 'Cấp', { h1: 'H1, mỗi trang một cái', h2: 'H2, đầu khu vực', h3: 'H3', h4: 'H4' }),
                    changeProp: true
                }]
            }
        }
    });

    Components.addType('dv-link', {
        extend: 'link',
        isComponent: el => el.tagName === 'A' && !el.className,
        model: { defaults: { name: 'Liên kết', traits: linkTraits } }
    });

    Components.addType('dv-icon', {
        isComponent: hasClass('dv-icon'),
        model: {
            defaults: {
                name: 'Icon',
                tagName: 'span',
                droppable: false,
                traits: [
                    { type: 'dv-icon', name: 'data-icon', label: 'Biểu tượng' },
                    choice('data-kieu', 'Kiểu', { '': 'Thường', khung: 'Có khung nền' })
                ]
            },
            init() {
                this.on('change:attributes:data-icon', this.draw);
                this.draw();
            },
            draw() {
                const name = this.getAttributes()['data-icon'];
                this.set('content', icons[name] ? iconSvg(name) : '');
            }
        }
    });

    // Màu nhấn trong một câu chữ: bấm vào vẫn chọn cả tiêu đề hoặc đoạn văn.
    Components.addType('dv-accent', {
        extend: 'text',
        isComponent: el => el.tagName === 'EM',
        model: { defaults: { name: 'Màu nhấn', selectable: false, hoverable: false, draggable: false, layerable: false } }
    });

    // Cả trang: chỉ chỉnh màu thương hiệu, dùng chung cho mọi thành phần.
    const themeColors = ['--dv-primary', '--dv-ink', '--dv-muted', '--dv-soft', '--dv-dark'];
    Components.addType('wrapper', {
        model: { defaults: { name: 'Cả trang', traits: [], stylable: themeColors, 'stylable-require': themeColors } }
    });

    registerFields(editor);
    registerTabs(editor);
}

function registerFields({ Components }) {
    Components.addType('dv-input', {
        isComponent: el => el.tagName === 'INPUT' || el.tagName === 'TEXTAREA',
        model: {
            defaults: {
                name: 'Ô nhập chữ',
                droppable: false,
                traits: [
                    { name: 'name', label: 'Tên trường' },
                    { name: 'placeholder', label: 'Gợi ý' },
                    choice('type', 'Loại', { text: 'Chữ', tel: 'Điện thoại', email: 'Email', number: 'Số', date: 'Ngày' }),
                    { type: 'checkbox', name: 'required', label: 'Bắt buộc' }
                ]
            }
        }
    });

    Components.addType('dv-select', {
        isComponent: el => el.tagName === 'SELECT',
        model: {
            defaults: {
                name: 'Ô chọn',
                droppable: false,
                traits: [
                    { name: 'name', label: 'Tên trường' },
                    { type: 'textarea', name: 'optionLines', label: 'Lựa chọn, mỗi dòng một mục', changeProp: true }
                ]
            },
            init() {
                const labels = this.components().map(option => option.getInnerHTML());
                this.set('optionLines', labels.join('\n'), { silent: true });
                this.on('change:optionLines', () => this.components(
                    this.get('optionLines').split('\n').map(line => line.trim()).filter(Boolean)
                        .map(line => ({ tagName: 'option', layerable: false, components: [{ type: 'textnode', content: line }] }))
                ));
            }
        }
    });
}

function registerTabs(editor) {
    const { Components } = editor;
    const fixed = { draggable: false, copyable: false, removable: false };

    // Tab thứ n đi với nội dung thứ n, nên chỉ thêm và xóa qua hai nút bên dưới để không lệch cặp.
    const partsOf = tabs => ({
        list: tabs.findType('dv-tab-list')[0],
        buttons: tabs.findType('dv-tab').filter(tab => tab.closestType('dv-tabs') === tabs),
        panels: tabs.components().filter(child => child.is('dv-tab-panel'))
    });
    const setOn = (part, on) => part.getEl()?.classList.toggle('is-on', on);
    const openTab = (tabs, index) => {
        const { buttons, panels } = partsOf(tabs);
        buttons.forEach((button, i) => setOn(button, i === index));
        panels.forEach((panel, i) => setOn(panel, i === index));
    };

    const tabsButtons = [
        { type: 'button', name: 'add-tab', label: false, full: true, text: 'Thêm tab', command: 'dv:tab-add' },
        { type: 'button', name: 'remove-tab', label: false, full: true, text: 'Xóa tab đang mở', command: 'dv:tab-remove' }
    ];

    Components.addType('dv-tabs', {
        isComponent: hasClass('dv-tabs'),
        model: { defaults: { name: 'Tab', droppable: false, traits: tabsButtons } }
    });
    Components.addType('dv-tab-list', {
        isComponent: hasClass('dv-tab-list'),
        model: { defaults: { name: 'Hàng nút tab', droppable: false, traits: [], ...fixed } }
    });
    Components.addType('dv-tab', {
        extend: 'text',
        isComponent: hasClass('dv-tab'),
        model: { defaults: { name: 'Nút tab', traits: tabsButtons, ...fixed } }
    });
    Components.addType('dv-tab-panel', {
        isComponent: hasClass('dv-tab-panel'),
        model: { defaults: { name: 'Nội dung tab', traits: [], ...fixed } }
    });

    const selectedTabs = () => {
        const selected = editor.getSelected();
        return selected.is('dv-tabs') ? selected : selected.closestType('dv-tabs');
    };
    editor.Commands.add('dv:tab-add', () => {
        const tabs = selectedTabs();
        const { list, buttons } = partsOf(tabs);
        list.append('<a class="dv-tab" role="button" href="#">Tab mới</a>');
        tabs.append('<div class="dv-tab-panel"><div class="dv-stack"><p class="dv-text">Nội dung tab</p></div></div>');
        openTab(tabs, buttons.length);
    });
    editor.Commands.add('dv:tab-remove', () => {
        const tabs = selectedTabs();
        const { buttons, panels } = partsOf(tabs);
        if (buttons.length < 2) {
            return;
        }
        const index = Math.max(0, buttons.findIndex(button => button.getEl()?.classList.contains('is-on')));
        editor.select(tabs);
        buttons[index].remove();
        panels[index].remove();
        // Tab đầu phải là tab mở sẵn trên trang công khai.
        const left = partsOf(tabs);
        left.buttons[0].addClass('is-on');
        left.panels[0].addClass('is-on');
        openTab(tabs, 0);
    });

    // Chọn một tab, hoặc thứ gì bên trong nội dung của nó, thì mở tab đó trong khung thiết kế.
    editor.on('component:selected', component => {
        const part = component.is('dv-tab') || component.is('dv-tab-panel')
            ? component
            : component.closestType('dv-tab') || component.closestType('dv-tab-panel');
        if (part) {
            const tabs = part.closestType('dv-tabs');
            const { buttons, panels } = partsOf(tabs);
            openTab(tabs, Math.max(buttons.indexOf(part), panels.indexOf(part)));
        }
    });
}

function registerTraits(editor) {
    // Ô liên kết, gợi ý sẵn các khu vực và popup có mã trên trang.
    editor.Traits.addType('dv-link', {
        createInput({ component }) {
            const box = document.createElement('div');
            const input = document.createElement('input');
            const list = document.createElement('datalist');
            list.id = `dv-link-${component.cid}`;
            input.setAttribute('list', list.id);
            input.placeholder = 'https://… hoặc #mã';
            input.addEventListener('focus', () => {
                const ids = editor.getWrapper().find('.dv-popup, .dv-section, .dv-stack, .dv-stats, .dv-hero')
                    .map(target => [target.getAttributes().id, target.getName()])
                    .filter(([id]) => id);
                list.replaceChildren(...ids.map(([id, name]) => new Option(name, `#${id}`)));
            });
            box.append(input, list);
            return box;
        },
        onEvent({ elInput, component, trait }) {
            component.addAttributes({ [trait.getName()]: elInput.querySelector('input').value.trim() });
        },
        onUpdate({ elInput, component, trait }) {
            elInput.querySelector('input').value = component.getAttributes()[trait.getName()] ?? '';
        }
    });

    editor.Traits.addType('dv-icon', {
        eventCapture: ['click'],
        createInput() {
            const box = document.createElement('div');
            box.className = 'designer-icons';
            box.innerHTML = Object.entries(icons)
                .map(([name, { label }]) => `<button type="button" data-name="${name}" title="${label}" aria-label="${label}">${iconSvg(name)}</button>`)
                .join('');
            return box;
        },
        onEvent({ component, event }) {
            const name = event.target.closest?.('button')?.dataset.name;
            if (name) {
                component.addAttributes({ 'data-icon': name });
            }
        },
        onUpdate({ elInput, component }) {
            const current = component.getAttributes()['data-icon'];
            elInput.querySelectorAll('button').forEach(button => button.classList.toggle('is-on', button.dataset.name === current));
        }
    });
}
