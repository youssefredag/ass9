const storageKey = "contacts";

let contacts = [];
let editingId = null;
let avatarData = "";

const modalElement = document.getElementById("contactModal");
const contactModal = new bootstrap.Modal(modalElement);
const toast = new bootstrap.Toast(document.getElementById("appToast"), { delay: 1700 });

const elements = {
    statsRow: document.getElementById("statsRow"),
    contactsGrid: document.getElementById("contactsGrid"),
    contactsSubtitle: document.getElementById("contactsSubtitle"),
    favoritesList: document.getElementById("favoritesList"),
    emergencyList: document.getElementById("emergencyList"),
    favoritesMobileList: document.getElementById("favoritesMobileList"),
    emergencyMobileList: document.getElementById("emergencyMobileList"),
    searchInput: document.getElementById("searchInput"),
    form: document.getElementById("contactForm"),
    modalTitle: document.getElementById("modalTitle"),
    contactId: document.getElementById("contactId"),
    name: document.getElementById("contactName"),
    phone: document.getElementById("contactPhone"),
    email: document.getElementById("contactEmail"),
    address: document.getElementById("contactAddress"),
    group: document.getElementById("contactGroup"),
    notes: document.getElementById("contactNotes"),
    favorite: document.getElementById("contactFavorite"),
    emergency: document.getElementById("contactEmergency"),
    avatarInput: document.getElementById("avatarInput"),
    avatarPreview: document.getElementById("avatarPreview"),
    nameError: document.getElementById("contactNameError"),
    phoneError: document.getElementById("contactPhoneError"),
    emailError: document.getElementById("contactEmailError"),
    toastMessage: document.getElementById("toastMessage")
};

const validators = {
    name: /^[a-zA-Z\u0600-\u06FF\s]{2,50}$/,
    phone: /^(\+20|0020|20)?0?1[0125][0-9]{8}$/,
    email: /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/
};

const avatarGradients = [
    "linear-gradient(135deg, #3b82f6, #2563eb)",
    "linear-gradient(135deg, #8b5cf6, #7c3aed)",
    "linear-gradient(135deg, #10b981, #0d9488)",
    "linear-gradient(135deg, #f43f5e, #db2777)",
    "linear-gradient(135deg, #f59e0b, #ea580c)",
    "linear-gradient(135deg, #06b6d4, #2563eb)",
    "linear-gradient(135deg, #6366f1, #8b5cf6)",
    "linear-gradient(135deg, #d946ef, #db2777)"
];

const groupStyles = {
    family: ["#dbeafe", "#1d4ed8"],
    friends: ["#dcfce7", "#15803d"],
    work: ["#f3e8ff", "#7e22ce"],
    school: ["#fef3c7", "#b45309"],
    other: ["#f3f4f6", "#374151"]
};

function loadContacts() {
    const savedContacts = localStorage.getItem(storageKey);
    contacts = savedContacts ? JSON.parse(savedContacts) : [];
}

function saveContacts() {
    localStorage.setItem(storageKey, JSON.stringify(contacts));
}

function makeId() {
    return `contact_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

function escapeHtml(value = "") {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function getInitials(name = "") {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length > 1) {
        return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return parts[0] ? parts[0][0].toUpperCase() : "?";
}

function getAvatar(contact, size = "large") {
    const smallClass = size === "small" ? " avatar-small" : "";

    if (contact.avatar) {
        return `
            <div class="avatar-box${smallClass}">
                <img src="${contact.avatar}" alt="${escapeHtml(contact.name)}">
            </div>
        `;
    }

    const gradient = avatarGradients[contact.name.length % avatarGradients.length];
    return `
        <div class="avatar-box${smallClass}">
            <div class="avatar-initials" style="background: ${gradient};">${getInitials(contact.name)}</div>
        </div>
    `;
}

function getGroupTag(group) {
    if (!group) {
        return "";
    }

    const [bg, color] = groupStyles[group] || groupStyles.other;
    return `<span class="tag" style="background: ${bg}; color: ${color};">${escapeHtml(group)}</span>`;
}

function renderStats() {
    const favoriteCount = contacts.filter((contact) => contact.isFavorite).length;
    const emergencyCount = contacts.filter((contact) => contact.isEmergency).length;

    const stats = [
        ["Total", contacts.length, "fa-users", "gradient-blue"],
        ["Favorites", favoriteCount, "fa-star", "gradient-amber"],
        ["Emergency", emergencyCount, "fa-heart-pulse", "gradient-rose"]
    ];

    elements.statsRow.innerHTML = stats.map(([label, value, icon, gradient]) => `
        <div class="col-6 col-md-4">
            <article class="stat-card h-100">
                <div class="d-flex align-items-center gap-3">
                    <span class="stat-icon ${gradient}">
                        <i class="fa-solid ${icon}"></i>
                    </span>
                    <span>
                        <small>${label}</small>
                        <strong>${value}</strong>
                    </span>
                </div>
            </article>
        </div>
    `).join("");

    elements.contactsSubtitle.textContent = `Manage and organize your ${contacts.length} contacts`;
}

function renderContacts(list = contacts) {
    if (!list.length) {
        elements.contactsGrid.innerHTML = `
            <div class="empty-state">
                <span class="empty-icon"><i class="fa-solid fa-address-book"></i></span>
                <p>No contacts found</p>
                <small>Click "Add Contact" to get started</small>
            </div>
        `;
        return;
    }

    elements.contactsGrid.innerHTML = list.map((contact) => {
        const emailLine = contact.email ? `
            <div class="detail-line">
                <span class="detail-icon bg-violet-subtle text-violet"><i class="fa-solid fa-envelope"></i></span>
                <span>${escapeHtml(contact.email)}</span>
            </div>
        ` : "";

        const addressLine = contact.address ? `
            <div class="detail-line">
                <span class="detail-icon bg-success-subtle text-success"><i class="fa-solid fa-location-dot"></i></span>
                <span>${escapeHtml(contact.address)}</span>
            </div>
        ` : "";

        const favoriteBadge = contact.isFavorite ? `<span class="badge-dot favorite"><i class="fa-solid fa-star"></i></span>` : "";
        const emergencyBadge = contact.isEmergency ? `<span class="badge-dot emergency"><i class="fa-solid fa-heart-pulse"></i></span>` : "";
        const emergencyTag = contact.isEmergency ? `<span class="tag" style="background:#fff1f2;color:#e11d48;"><i class="fa-solid fa-heart-pulse"></i>Emergency</span>` : "";
        const emailButton = contact.email ? `
            <button class="card-action email" type="button" onclick="emailContact('${escapeHtml(contact.email)}')" title="Email">
                <i class="fa-solid fa-envelope"></i>
            </button>
        ` : "";

        return `
            <div class="col-12 col-sm-6">
                <article class="contact-card">
                    <div class="contact-body">
                        <div class="d-flex align-items-start gap-3">
                            <div class="avatar-box">
                                ${contact.avatar ? `<img src="${contact.avatar}" alt="${escapeHtml(contact.name)}">` : `<div class="avatar-initials" style="background:${avatarGradients[contact.name.length % avatarGradients.length]};">${getInitials(contact.name)}</div>`}
                                ${favoriteBadge}
                                ${emergencyBadge}
                            </div>
                            <div class="min-w-0 flex-grow-1 pt-1">
                                <h3 class="contact-name">${escapeHtml(contact.name)}</h3>
                                <div class="detail-line mt-2">
                                    <span class="detail-icon bg-primary-subtle text-primary"><i class="fa-solid fa-phone"></i></span>
                                    <span>${escapeHtml(contact.phone)}</span>
                                </div>
                            </div>
                        </div>

                        <div class="d-grid gap-2 mt-3">
                            ${emailLine}
                            ${addressLine}
                        </div>

                        <div class="contact-tags">
                            ${getGroupTag(contact.group)}
                            ${emergencyTag}
                        </div>
                    </div>
                    <div class="contact-actions">
                        <div class="action-group">
                            <a class="card-action call" href="tel:${escapeHtml(contact.phone)}" title="Call">
                                <i class="fa-solid fa-phone"></i>
                            </a>
                            ${emailButton}
                        </div>
                        <div class="action-group">
                            <button class="card-action favorite ${contact.isFavorite ? "active" : ""}" type="button" onclick="toggleFavorite('${contact.id}')" title="Favorite">
                                <i class="fa-${contact.isFavorite ? "solid" : "regular"} fa-star"></i>
                            </button>
                            <button class="card-action emergency ${contact.isEmergency ? "active" : ""}" type="button" onclick="toggleEmergency('${contact.id}')" title="Emergency">
                                <i class="fa-${contact.isEmergency ? "solid" : "regular"} ${contact.isEmergency ? "fa-heart-pulse" : "fa-heart"}"></i>
                            </button>
                            <button class="card-action edit" type="button" onclick="openEditModal('${contact.id}')" title="Edit">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button class="card-action delete" type="button" onclick="deleteContact('${contact.id}')" title="Delete">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </article>
            </div>
        `;
    }).join("");
}

function renderSideList(target, list, type) {
    if (!list.length) {
        target.innerHTML = `<div class="side-empty text-center py-4">No ${type === "favorite" ? "favorites yet" : "emergency contacts"}</div>`;
        return;
    }

    target.innerHTML = list.map((contact) => `
        <a class="side-item ${type === "emergency" ? "emergency" : ""}" href="tel:${escapeHtml(contact.phone)}">
            ${getAvatar(contact, "small")}
            <span class="min-w-0 flex-grow-1">
                <h3>${escapeHtml(contact.name)}</h3>
                <p>${escapeHtml(contact.phone)}</p>
            </span>
            <span class="side-call ${type === "emergency" ? "text-danger bg-danger-subtle" : ""}">
                <i class="fa-solid fa-phone"></i>
            </span>
        </a>
    `).join("");
}

function renderAll() {
    const query = elements.searchInput.value.trim().toLowerCase();
    const filtered = contacts.filter((contact) => {
        return contact.name.toLowerCase().includes(query)
            || contact.phone.includes(query)
            || contact.email.toLowerCase().includes(query);
    });

    renderStats();
    renderContacts(filtered);

    const favorites = contacts.filter((contact) => contact.isFavorite);
    const emergencies = contacts.filter((contact) => contact.isEmergency);

    renderSideList(elements.favoritesList, favorites, "favorite");
    renderSideList(elements.emergencyList, emergencies, "emergency");
    renderSideList(elements.favoritesMobileList, favorites, "favorite");
    renderSideList(elements.emergencyMobileList, emergencies, "emergency");
}

function showToast(message) {
    elements.toastMessage.textContent = message;
    toast.show();
}

function resetValidation() {
    [
        [elements.name, elements.nameError],
        [elements.phone, elements.phoneError],
        [elements.email, elements.emailError]
    ].forEach(([input, error]) => {
        input.classList.remove("is-invalid");
        error.classList.add("d-none");
    });
}

function setInvalid(input, error, message) {
    input.classList.add("is-invalid");
    error.textContent = message;
    error.classList.remove("d-none");
    input.focus();
}

function resetAvatar() {
    avatarData = "";
    elements.avatarInput.value = "";
    elements.avatarPreview.innerHTML = `<i class="fa-solid fa-user"></i>`;
}

function openAddModal() {
    editingId = null;
    elements.modalTitle.textContent = "Add New Contact";
    elements.form.reset();
    elements.contactId.value = "";
    resetValidation();
    resetAvatar();
    contactModal.show();
}

function openEditModal(id) {
    const contact = contacts.find((item) => item.id === id);

    if (!contact) {
        return;
    }

    editingId = id;
    avatarData = contact.avatar || "";
    elements.modalTitle.textContent = "Edit Contact";
    elements.contactId.value = id;
    elements.name.value = contact.name;
    elements.phone.value = contact.phone;
    elements.email.value = contact.email;
    elements.address.value = contact.address;
    elements.group.value = contact.group;
    elements.notes.value = contact.notes;
    elements.favorite.checked = contact.isFavorite;
    elements.emergency.checked = contact.isEmergency;
    resetValidation();

    elements.avatarPreview.innerHTML = avatarData
        ? `<img src="${avatarData}" alt="Avatar">`
        : getInitials(contact.name);

    contactModal.show();
}

function validateLive(input, error, regex, allowEmpty = false) {
    const value = input.value.trim();
    const valid = allowEmpty && !value ? true : regex.test(value);
    input.classList.toggle("is-invalid", !valid && value.length > 0);
    error.classList.toggle("d-none", valid || value.length === 0);
}

function normalizePhone(phone) {
    return phone.replace(/[\s\-()+]/g, "");
}

function submitContact(event) {
    event.preventDefault();
    resetValidation();

    const data = {
        name: elements.name.value.trim(),
        phone: elements.phone.value.trim(),
        email: elements.email.value.trim(),
        address: elements.address.value.trim(),
        group: elements.group.value,
        notes: elements.notes.value.trim(),
        avatar: avatarData,
        isFavorite: elements.favorite.checked,
        isEmergency: elements.emergency.checked
    };

    if (!data.name) {
        setInvalid(elements.name, elements.nameError, "Please enter a name for the contact!");
        return;
    }

    if (!validators.name.test(data.name)) {
        setInvalid(elements.name, elements.nameError, "Name should contain only letters and spaces (2-50 characters)");
        return;
    }

    if (!data.phone) {
        setInvalid(elements.phone, elements.phoneError, "Please enter a phone number!");
        return;
    }

    if (!validators.phone.test(data.phone)) {
        setInvalid(elements.phone, elements.phoneError, "Please enter a valid Egyptian phone number");
        return;
    }

    const duplicate = contacts.find((contact) => {
        return contact.id !== editingId && normalizePhone(contact.phone) === normalizePhone(data.phone);
    });

    if (duplicate) {
        setInvalid(elements.phone, elements.phoneError, `A contact with this phone number already exists: ${duplicate.name}`);
        return;
    }

    if (data.email && !validators.email.test(data.email)) {
        setInvalid(elements.email, elements.emailError, "Please enter a valid email address");
        return;
    }

    if (editingId) {
        contacts = contacts.map((contact) => {
            return contact.id === editingId ? { ...contact, ...data } : contact;
        });
        showToast("Contact has been updated successfully.");
    } else {
        contacts.push({
            id: makeId(),
            ...data,
            createdAt: new Date().toISOString()
        });
        showToast("Contact has been added successfully.");
    }

    saveContacts();
    contactModal.hide();
    renderAll();
}

function readAvatar(event) {
    const file = event.target.files[0];

    if (!file) {
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        avatarData = reader.result;
        elements.avatarPreview.innerHTML = `<img src="${avatarData}" alt="Avatar">`;
    };
    reader.readAsDataURL(file);
}

function toggleFavorite(id) {
    const contact = contacts.find((item) => item.id === id);
    if (!contact) {
        return;
    }
    contact.isFavorite = !contact.isFavorite;
    saveContacts();
    renderAll();
}

function toggleEmergency(id) {
    const contact = contacts.find((item) => item.id === id);
    if (!contact) {
        return;
    }
    contact.isEmergency = !contact.isEmergency;
    saveContacts();
    renderAll();
}

function deleteContact(id) {
    const contact = contacts.find((item) => item.id === id);
    if (!contact) {
        return;
    }

    const backdrop = document.createElement("div");
    backdrop.className = "confirm-backdrop";
    backdrop.innerHTML = `
        <div class="confirm-box">
            <h3>Delete Contact?</h3>
            <p>Are you sure you want to delete ${escapeHtml(contact.name)}? This action cannot be undone.</p>
            <div class="d-flex gap-2 mt-3">
                <button class="btn app-btn-muted" type="button" data-confirm="cancel">Cancel</button>
                <button class="btn btn-danger rounded-3 fw-semibold py-2 flex-fill" type="button" data-confirm="delete">Yes, delete it!</button>
            </div>
        </div>
    `;

    backdrop.addEventListener("click", (event) => {
        const action = event.target.dataset.confirm;
        if (event.target === backdrop || action === "cancel") {
            backdrop.remove();
        }

        if (action === "delete") {
            contacts = contacts.filter((item) => item.id !== id);
            saveContacts();
            renderAll();
            backdrop.remove();
            showToast("Contact has been deleted.");
        }
    });

    document.body.appendChild(backdrop);
}

function emailContact(email) {
    if (!email) {
        showToast("This contact does not have an email address.");
        return;
    }
    window.location.href = `mailto:${email}`;
}

document.getElementById("addContactBtn").addEventListener("click", openAddModal);
elements.form.addEventListener("submit", submitContact);
elements.searchInput.addEventListener("input", renderAll);
elements.avatarInput.addEventListener("change", readAvatar);
elements.name.addEventListener("input", () => validateLive(elements.name, elements.nameError, validators.name));
elements.phone.addEventListener("input", () => validateLive(elements.phone, elements.phoneError, validators.phone));
elements.email.addEventListener("input", () => validateLive(elements.email, elements.emailError, validators.email, true));
modalElement.addEventListener("hidden.bs.modal", () => {
    editingId = null;
    resetValidation();
});

window.toggleFavorite = toggleFavorite;
window.toggleEmergency = toggleEmergency;
window.openEditModal = openEditModal;
window.deleteContact = deleteContact;
window.emailContact = emailContact;

loadContacts();
renderAll();
