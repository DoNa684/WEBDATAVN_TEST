// Phần tương tác của trang công khai: menu điện thoại, tab, popup, biểu mẫu.
// Lắng nghe trên document để vẫn chạy khi nội dung trang được thay.

const openPopup = popup => {
    document.querySelectorAll('dialog[open]').forEach(other => other.close());
    popup.showModal();
};

// Nút hoặc liên kết trỏ tới "#mã-popup" sẽ mở popup đó.
const popupOf = hash => {
    const target = hash?.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
    return target instanceof HTMLDialogElement ? target : null;
};

const setMenu = (topbar, open) => {
    topbar.querySelector('.dv-links')?.classList.toggle('is-open', open);
    topbar.querySelector('.dv-menu-btn')?.setAttribute('aria-expanded', open);
};

const showTab = tab => {
    const tabs = tab.closest('.dv-tabs');
    const own = selector => [...tabs.querySelectorAll(selector)].filter(el => el.closest('.dv-tabs') === tabs);
    const buttons = own('.dv-tab');
    buttons.forEach(button => {
        button.classList.toggle('is-on', button === tab);
        button.setAttribute('aria-pressed', button === tab);
    });
    own('.dv-tab-panel').forEach((panel, i) => panel.classList.toggle('is-on', i === buttons.indexOf(tab)));
};

document.addEventListener('click', event => {
    const target = event.target;

    const link = target.closest('a[href^="#"]');
    const popup = link && popupOf(link.getAttribute('href'));
    if (popup) {
        event.preventDefault();
        openPopup(popup);
    }

    const menu = target.closest('.dv-menu-btn');
    if (menu) {
        setMenu(menu.closest('.dv-topbar'), menu.getAttribute('aria-expanded') !== 'true');
    } else if (target.closest('.dv-links a')) {
        setMenu(target.closest('.dv-topbar'), false);
    }

    const tab = target.closest('.dv-tab');
    if (tab) {
        event.preventDefault();
        showTab(tab);
    }

    if (target.closest('.dv-popup-close')) {
        target.closest('dialog').close();
    }
}, true);

// ---- Biểu mẫu ----

// Họ tên và số điện thoại nhận ra qua tên trường. Các ô khác gửi kèm nhãn khách nhìn thấy,
// nên thêm hay bớt ô trong /admin không phải sửa gì ở máy chủ.
const readForm = form => {
    const data = { fullName: '', phone: '', answers: [] };
    for (const input of form.querySelectorAll('input, select, textarea')) {
        if (input.name === 'fullName' || input.name === 'phone') {
            data[input.name] = input.value;
        } else {
            const label = input.closest('.dv-field')?.querySelector('span')?.textContent.trim();
            data.answers.push({ label: label || input.placeholder || input.name, value: input.value });
        }
    }
    return data;
};

// Dòng thông báo nằm trong biểu mẫu, chỉ thêm vào khi cần nên không phải có sẵn trong thiết kế.
const setNote = (form, text, isError) => {
    let note = form.querySelector('.dv-form-note');
    if (!note) {
        note = document.createElement('p');
        note.className = 'dv-form-note';
        note.setAttribute('role', 'status');
        form.append(note);
    }
    note.toggleAttribute('data-loi', isError);
    note.textContent = text;
};

const sendErrors = {
    400: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
    429: 'Bạn đã gửi nhiều lần liên tiếp. Vui lòng thử lại sau một phút.'
};

const send = async data => {
    let response;
    try {
        response = await fetch('/api/tu-van', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
    } catch {
        throw new Error('Không kết nối được. Vui lòng kiểm tra mạng rồi gửi lại.');
    }
    if (!response.ok) {
        const detail = response.status === 400 && (await response.json().catch(() => null))?.detail;
        throw new Error(detail || sendErrors[response.status] || 'Chưa gửi được yêu cầu. Vui lòng thử lại sau.');
    }
};

document.addEventListener('submit', async event => {
    const form = event.target.closest('.dv-form');
    if (!form) {
        return;
    }

    event.preventDefault();
    const buttons = form.querySelectorAll('button');
    buttons.forEach(button => { button.disabled = true; });
    setNote(form, 'Đang gửi…', false);
    try {
        // Cửa sổ Xem thử của /admin không lưu gì, để danh sách khách không lẫn dữ liệu thử.
        if (!('xemThu' in document.body.dataset)) {
            await send(readForm(form));
        }
        form.reset();
        const popup = popupOf(form.dataset.xong);
        setNote(form, popup ? '' : 'Đã gửi yêu cầu. Cảm ơn bạn.', false);
        if (popup) {
            openPopup(popup);
        }
    } catch (error) {
        setNote(form, error.message, true);
    } finally {
        buttons.forEach(button => { button.disabled = false; });
    }
});
