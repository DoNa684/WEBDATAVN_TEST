// Các khối trong tab "Thành phần" và trang chủ mẫu.
// Trang mẫu ghép từ chính các khối này, nên phần nào cũng kéo thả lại được.

import { iconSvg } from './icons.js';

const icon = (name, kieu) => `<span class="dv-icon" data-icon="${name}"${kieu ? ` data-kieu="${kieu}"` : ''}></span>`;
const label = text => `<span class="dv-label">${text}</span>`;
const kicker = text => `<div class="dv-kicker">${text}</div>`;
const text = value => `<p class="dv-text">${value}</p>`;
const button = (value, href, { kieu, before = '', after = '' } = {}) =>
    `<a class="dv-btn" href="${href}"${kieu ? ` data-kieu="${kieu}"` : ''}>${before}${label(value)}${after}</a>`;
const consultButton = () => button('Đăng ký tư vấn', '#tu-van', { after: icon('arrow-right') });

const section = (id, content, { nen } = {}) =>
    `<section class="dv-section"${id ? ` id="${id}"` : ''}${nen ? ` data-nen="${nen}"` : ''}><div class="dv-wrap">${content}</div></section>`;
const stack = (content, id) => `<div class="dv-stack"${id ? ` id="${id}"` : ''}>${content}</div>`;
const cols = (items, { cot, can } = {}) =>
    `<div class="dv-cols"${cot ? ` data-cot="${cot}"` : ''}${can ? ` data-can="${can}"` : ''}>${items.join('')}</div>`;
const card = content => `<div class="dv-card">${content}</div>`;

const step = (no, title, detail) =>
    `<div class="dv-step"><span class="dv-step-no">${no}</span><div><b>${title}</b><small>${detail}</small></div></div>`;
const steps = items => `<div class="dv-steps">${items.map(([title, detail], i) => step(`0${i + 1}`, title, detail)).join('')}</div>`;
const stat = (name, value, detail) =>
    `<div class="dv-stat">${icon(name, 'khung')}<div><b>${value}</b><span>${detail}</span></div></div>`;
const tabs = items => `<div class="dv-tabs">
    <div class="dv-tab-list">${items.map(([title], i) => `<a class="dv-tab${i ? '' : ' is-on'}" role="button" href="#">${title}</a>`).join('')}</div>
    ${items.map(([, content], i) => `<div class="dv-tab-panel${i ? '' : ' is-on'}">${content}</div>`).join('')}</div>`;
const faq = (question, answer, open) =>
    `<details class="dv-faq"${open ? ' open' : ''}><summary>${question}</summary>${text(answer)}</details>`;
const popup = (id, content) =>
    `<dialog class="dv-popup" id="${id}"><button type="button" class="dv-popup-close" aria-label="Đóng">×</button><div class="dv-popup-in">${content}</div></dialog>`;
const field = (title, control) => `<label class="dv-field"><span>${title}</span>${control}</label>`;

// "home" là "/" khi đặt ở trang con, để menu dẫn về đúng khu vực của trang chủ.
const topbar = (home = '') => `<header class="dv-topbar"><nav class="dv-wrap dv-topbar-in">
    <a class="dv-logo" href="/"><img src="/images/logo-datavn.jpg" alt="DataVN – Kho báu Việt"></a>
    <div class="dv-links">
        <a href="${home}#giai-phap">Giải pháp</a><a href="${home}#he-sinh-thai">Hệ sinh thái</a><a href="${home}#khach-hang">Khách hàng</a>
        <a href="https://dataviet.vn/chi-tiet-huong-dan">Kiến thức</a><a href="${home}#ve-data-viet">Về Data Việt</a><a href="${home}#ho-tro">Hỗ trợ</a>
    </div>
    ${consultButton()}
    <button type="button" class="dv-menu-btn" aria-label="Menu" aria-expanded="false">${icon('menu')}</button>
</nav></header>`;

const mockCard = (name, value, change) => `<div class="dv-mock-card"><span>${name}</span><strong>${value}</strong><small>${change}</small></div>`;
const mock = () => `<div class="dv-mock">
    <div class="dv-mock-screen">
        <div class="dv-mock-rail"><b>D<em>.</em></b>${['layout-dashboard', 'clipboard-list', 'warehouse', 'truck', 'user', 'chart-column'].map(name => icon(name)).join('')}</div>
        <div class="dv-mock-panel">
            <div class="dv-mock-head"><strong>Tổng quan kinh doanh</strong><span>Tháng 12/2026 · Minh họa</span></div>
            <div class="dv-mock-cards">${mockCard('Doanh thu', '12,86 tỷ', '↗ 18,2%')}${mockCard('Đơn hàng', '8.642', '↗ 12,5%')}${mockCard('Phải thu', '1,24 tỷ', '↓ 5,6%')}</div>
            <div class="dv-mock-chart">
                <div class="dv-mock-head"><strong>Doanh thu theo ngày</strong><span><em>● Tháng này</em> ● Tháng trước</span></div>
                <img src="/images/bieu-do-minh-hoa.svg" alt="Biểu đồ doanh thu minh họa">
            </div>
        </div>
    </div>
    <div class="dv-mock-notice">${icon('circle-check')}<div><b>Đã đối soát tiền hàng</b><small>Đơn DH-1082 · 12.500.000 đ</small></div></div>
</div>`;

const hero = () => `<section class="dv-hero"><div class="dv-wrap dv-hero-in">
    ${stack(`${kicker('Phần mềm quản trị DataVN')}
        <h1>Quản trị toàn diện<br>cho <em>nhà phân phối<br>và chuỗi bán lẻ</em></h1>
        ${text('Quản lý đơn hàng, tồn kho, giao nhận và công nợ trên cùng một hệ thống. Nắm rõ doanh thu và dòng tiền của từng nhãn hàng, từng chi nhánh.')}
        <div class="dv-actions">${consultButton()}${button('Xem demo', '#demo-1', { kieu: 'vien', before: icon('circle-play') })}</div>`)}
    ${mock()}
</div></section>`;

const stats = () => `<div class="dv-stats dv-wrap">${[
    stat('award', '10+ năm', 'Phát triển sản phẩm'),
    stat('warehouse', '300+', 'Nhà phân phối'),
    stat('store', '70', 'Siêu thị'),
    stat('clipboard-list', '50.000', 'Đơn hàng mỗi ngày')
].join('')}</div>`;

const solution = (title, detail, items) => [
    stack(`<h3>${title}</h3>${text(detail)}${button('Trao đổi về giải pháp này →', '#tu-van', { kieu: 'chu' })}`),
    card(steps(items))
];
const solutions = () => section('giai-phap', stack(`${kicker('Giải pháp theo mô hình')}<h2>Giải pháp cho từng mô hình kinh doanh</h2>${tabs([
    ['Nhà phân phối', cols(solution('Nhiều nhãn hàng, một sổ công nợ',
        'Một điểm bán đặt hàng từ nhiều nhãn hàng. Kế toán cần biết tổng số tiền phải thu và có thể kiểm tra từng đơn khi phát sinh chênh lệch.',
        [['Bán hàng', 'Đối chiếu giá và khuyến mại theo nhãn hàng'], ['Kho và giao nhận', 'Gom đơn theo chuyến, ghi nhận hàng trả lại'], ['Kế toán', 'Theo dõi tổng công nợ của từng điểm bán']]), { can: 'giua' })],
    ['Chuỗi siêu thị', cols(solution('Theo dõi từng chi nhánh trong cùng hệ thống',
        'Khi một cửa hàng sắp hết hàng, người quản lý cần biết nơi nào còn tồn và doanh thu tại từng điểm bán.',
        [['Tại quầy', 'Ghi nhận bán hàng và khuyến mại'], ['Tại kho', 'Kiểm kê và theo dõi hàng hóa từng cửa hàng'], ['Điều hành', 'So sánh doanh thu giữa các chi nhánh']]), { can: 'giua' })],
    ['Nhà cung cấp', cols(solution('Theo dõi từ đơn đặt đến thực giao',
        'DMS dành cho nhà cung cấp đang được phát triển. Định hướng là giúp giám sát bán hàng phân biệt doanh số đặt, xác nhận và thực giao.',
        [['Thị trường', 'Quản lý tuyến và lượt viếng thăm'], ['Nhà phân phối', 'Xác nhận và thực hiện đơn được phân công'], ['Quản lý', 'Đối chiếu kết quả thực giao với chỉ tiêu']]), { can: 'giua' })]
])}`), { nen: 'nhat' });

const flowSteps = [
    ['Bán hàng', 'Lập đơn DH-1082 gồm 50 thùng × 250.000 đ.', 'Đã đặt'],
    ['Kho hàng', 'Xác nhận xuất đủ 50 thùng cho chuyến giao.', 'Đã xuất kho'],
    ['Giao hàng', 'Khách nhận đủ hàng và chuyển khoản 12.500.000 đ.', 'Chờ đối soát'],
    ['Kế toán', 'Khớp giao dịch với đơn DH-1082. Phải thu còn 0 đ.', 'Đã đối soát']
];
const ecosystem = () => section('he-sinh-thai', cols([
    stack(`${kicker('Hệ sinh thái DataVN')}<h2>Một đơn hàng đi qua những bộ phận nào?</h2>
        ${text('Từ lúc nhân viên bán hàng lên đơn đến khi kế toán xác nhận đã thu tiền, mỗi bộ phận đều có thể theo dõi phần việc của mình.')}
        ${button('Thử quy trình giao hàng', '#demo-1', { after: icon('arrow-right') })}`),
    steps(flowSteps)
], { can: 'giua' }));

const nameList = names => card(names.map(name => `<div class="dv-step"><b>${name}</b></div>`).join(''));
const clients = () => section('khach-hang', stack(`${kicker('Khách hàng tiêu biểu')}<h2>Đồng hành cùng nhà phân phối và siêu thị</h2>${tabs([
    ['Nhà phân phối', nameList(['NPP Thiên Phú · Lạng Sơn', 'NPP Hoa Kiều · Nam Định', 'NPP Mai Linh · Lào Cai'])],
    ['Siêu thị', nameList(['Hệ thống siêu thị Thành Đô', 'Hệ thống siêu thị PTmart', 'Hệ thống siêu thị EcoMart'])]
])}`), { nen: 'nhat' });

const aboutAndHelp = () => section('', cols([
    stack(`${kicker('Về Data Việt')}<h2>Phát triển từ thực tế vận hành</h2>
        ${text('Từ năm 2016, Công ty Cổ phần Dữ liệu Data Việt phát triển DataVN cùng các doanh nghiệp phân phối và bán lẻ. Đội ngũ triển khai khảo sát quy trình, chuẩn hóa dữ liệu, đào tạo và hỗ trợ nhân viên khi đưa phần mềm vào sử dụng.')}
        ${text('Chúng tôi hướng đến kết nối nhà cung cấp, nhà phân phối và điểm bán để mỗi bên có thể ra quyết định từ dữ liệu kinh doanh của mình.')}`, 've-data-viet'),
    stack(`${kicker('Hỗ trợ')}
        ${faq('DataVN kết nối với những hệ thống nào?', 'Tùy phiên bản, DataVN hỗ trợ nhập dữ liệu từ DMS, xuất tệp cho phần mềm kế toán và kết nối hóa đơn điện tử. Đội triển khai sẽ xác nhận hình thức kết nối cho từng hệ thống.', true)}
        ${faq('Chi phí triển khai được tính thế nào?', 'Chi phí ban đầu phụ thuộc vào phạm vi chức năng, dữ liệu cần chuyển và đào tạo. Báo giá tách riêng khoản duy trì hằng năm.')}
        ${faq('Tôi cần chuẩn bị gì khi xem demo?', 'Hãy cho biết số nhãn hàng, kho, điểm bán và một nghiệp vụ đang mất nhiều thời gian. Có thể dùng số liệu giả lập để trao đổi.')}
        <a href="https://dataviet.vn/chi-tiet-huong-dan" target="_blank" rel="noopener">Tra cứu hướng dẫn sử dụng ↗</a>`, 'ho-tro')
]));

const callToAction = () => section('lien-he', `<div class="dv-row">
    ${stack(`<h2>Trao đổi về quy trình của doanh nghiệp</h2><p class="dv-text">Liên hệ Data Việt qua <a href="tel:0902538666">0902 538 666</a></p>`)}
    ${consultButton()}
</div>`, { nen: 'toi' });

const footer = () => '<footer class="dv-footer"><div class="dv-wrap dv-row"><b>© Data Việt</b></div></footer>';

const demoPopups = () => flowSteps.map(([title, detail, status], i) => popup(`demo-${i + 1}`, `
    ${kicker(`Demo · Bước ${i + 1}/${flowSteps.length}`)}<h3>${title}</h3>${text(detail)}
    <div class="dv-step"><b>DH-1082</b><span class="dv-pill">${status}</span></div>
    ${text('Dữ liệu minh họa · 12.500.000 đ')}
    <div class="dv-actions">${i ? button('Trước', `#demo-${i}`, { kieu: 'vien' }) : ''}${i < flowSteps.length - 1
        ? button('Tiếp theo →', `#demo-${i + 2}`)
        : button('Đăng ký tư vấn', '#tu-van')}</div>`)).join('');

const consultForm = () => `<form class="dv-form" data-xong="#tu-van-xong">
    ${field('Họ và tên', '<input name="fullName" type="text" required maxlength="80">')}
    ${field('Số điện thoại', '<input name="phone" type="tel" required pattern="0[0-9]{9}" title="10 chữ số, bắt đầu bằng 0" placeholder="10 chữ số, bắt đầu bằng 0">')}
    ${field('Mô hình kinh doanh', '<select name="segment"><option>Nhà phân phối</option><option>Chuỗi siêu thị</option><option>Nhà cung cấp</option></select>')}
    <button type="submit" class="dv-btn">${label('Gửi yêu cầu')}</button>
</form>`;
const consultPopups = () =>
    popup('tu-van', `<h3>Đăng ký tư vấn</h3>${text('Để lại thông tin, Data Việt sẽ liên hệ tư vấn cho bạn.')}${consultForm()}`)
    + popup('tu-van-xong', `<h3>Đã gửi yêu cầu</h3>${text('Cảm ơn bạn. Data Việt sẽ liên hệ lại với bạn.')}`);

export const homeTemplate = {
    title: 'Data Việt | Quản trị phân phối và bán lẻ',
    description: 'Quản lý đơn hàng, tồn kho, giao nhận và công nợ trên cùng một hệ thống cho nhà phân phối và chuỗi bán lẻ.',
    html: () => [topbar(), hero(), stats(), solutions(), ecosystem(), clients(), aboutAndHelp(), callToAction(), footer(), consultPopups(), demoPopups()].join('')
};

// Trang con mới có sẵn menu, chân trang và popup tư vấn, phần giữa để trống cho người dùng tự kéo thả.
export const subPageTemplate = {
    html: title => [
        topbar('/'),
        section('', stack(`<h1>${title}</h1>${text('Nhập nội dung giới thiệu tại đây.')}`), { nen: 'nhat' }),
        section('', stack(text('Nhập nội dung tại đây.'))),
        callToAction(), footer(), consultPopups()
    ].join('')
};

const group = (category, items) => items.map(([id, name, media, content, extra = {}]) => ({
    id, category, label: name, media: iconSvg(media), content, attributes: { class: 'designer-block-svg' }, ...extra
}));

export const createBlocks = isHome => [
    ...group('Cơ bản', [
        ['label', 'Label', 'tag', label('Nhãn mới')],
        ['heading', 'Tiêu đề', 'heading', '<h2>Tiêu đề mới</h2>'],
        ['text', 'Đoạn văn', 'text', text('Nhập nội dung tại đây.')],
        ['button', 'Button', 'mouse-pointer-click', button('Nút mới', '#')],
        ['icon', 'Icon', 'star', icon('star', 'khung')],
        ['image', 'Hình ảnh', 'image', { type: 'image' }, { activate: true }],
        ['link', 'Liên kết', 'link', '<a href="#">Liên kết mới</a>'],
        ['list', 'Danh sách', 'list', '<ul class="dv-list"><li>Ý thứ nhất</li><li>Ý thứ hai</li></ul>'],
        ['kicker', 'Nhãn đầu mục', 'minus', kicker('Nhãn đầu mục')],
        ['pill', 'Nhãn trạng thái', 'badge-check', '<span class="dv-pill">Đang hoạt động</span>'],
        ['divider', 'Đường kẻ', 'separator-horizontal', '<hr class="dv-divider">'],
        ['spacer', 'Khoảng trống', 'move-vertical', '<div class="dv-spacer"></div>']
    ]),
    ...group('Bố cục', [
        ['section', 'Khu vực', 'square', section('', stack(''))],
        ['cols-2', '2 cột', 'columns-2', cols([stack(''), stack('')])],
        ['cols-3', '3 cột', 'columns-3', cols([stack(''), stack(''), stack('')], { cot: 3 })],
        ['stack', 'Nhóm dọc', 'rows-3', stack('')],
        ['row', 'Hàng ngang', 'stretch-horizontal', '<div class="dv-row"></div>'],
        ['card', 'Thẻ', 'credit-card', card(`${icon('package', 'khung')}<h3>Tiêu đề thẻ</h3>${text('Mô tả ngắn.')}`)]
    ]),
    ...group('Thành phần', [
        ['stat', 'Số liệu', 'chart-column', stat('award', '100+', 'Mô tả số liệu')],
        ['step', 'Bước', 'list-ordered', step('01', 'Tên bước', 'Mô tả bước')],
        ['tabs', 'Tab', 'panel-top', tabs([['Tab 1', stack(text('Nội dung tab 1'))], ['Tab 2', stack(text('Nội dung tab 2'))]])],
        ['faq', 'Câu hỏi', 'circle-question-mark', faq('Câu hỏi?', 'Câu trả lời.')],
        ['popup', 'Popup', 'app-window', popup('popup-moi', `<h3>Tiêu đề popup</h3>${text('Nội dung popup.')}`)],
        ['form', 'Biểu mẫu', 'clipboard-list', consultForm()],
        ['field', 'Ô nhập', 'text-cursor-input', field('Tên ô', '<input name="field" type="text">')],
        ['mock', 'Khung minh họa', 'layout-dashboard', mock()]
    ]),
    ...group('Khu vực dựng sẵn', [
        ['topbar', 'TopBar', 'panel-top', topbar(isHome ? '' : '/')],
        ['hero', 'Banner', 'gallery-vertical', hero()],
        ['stats', 'Dải số liệu', 'chart-column', stats()],
        ['solutions', 'Giải pháp', 'panels-top-left', solutions()],
        ['ecosystem', 'Quy trình', 'list-ordered', ecosystem()],
        ['clients', 'Khách hàng', 'users', clients()],
        ['about', 'Giới thiệu và hỗ trợ', 'info', aboutAndHelp()],
        ['cta', 'Kêu gọi liên hệ', 'phone', callToAction()],
        ['footer', 'Chân trang', 'panel-bottom', footer()],
        ['consult', 'Popup tư vấn', 'message-circle', consultPopups()],
        ['demo', 'Popup demo', 'circle-play', demoPopups()]
    ])
];
