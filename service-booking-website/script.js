
let allServices = [];
let selectedService = null;

const DATA_FILE = "practice-data.csv";

function validateService(service) {
    return (
        service.service_id !== "" &&
        service.name !== "" &&
        service.available_slot !== "" &&
        Number.isFinite(service.duration_min) &&
        service.duration_min > 0 &&
        Number.isFinite(service.price) &&
        service.price >= 0
    );
}

async function loadServices() {
    const featuredContainer = document.getElementById("featured-services");
    const allServicesContainer = document.getElementById("all-services");
    const searchInput = document.getElementById("service-search");

    try {
        const response = await fetch(DATA_FILE);

        if (!response.ok) {
            throw new Error("Unable to load service data.");
        }

        const csvData = await response.text();
        const rows = csvData.trim().split(/\r?\n/);

        if (rows.length < 2) {
            throw new Error("The service dataset is empty.");
        }

        const records = rows.slice(1).map(row => {
            const [
                service_id,
                name,
                duration_min,
                price,
                available_slot
            ] = row.split(",").map(value => value.trim());

            return {
                service_id,
                name,
                duration_min: Number(duration_min),
                price: Number(price),
                available_slot
            };
        });

        const invalidServices = records.filter(
            service => !validateService(service)
        );

        allServices = records.filter(validateService);

        if (invalidServices.length > 0) {
            console.warn("Invalid service records:", invalidServices);
        }

        if (featuredContainer) {
            displayServices(
                allServices.slice(0, 3),
                featuredContainer,
                false
            );
        }

        if (allServicesContainer) {
            displayServices(
                allServices,
                allServicesContainer,
                true
            );
        }

        if (searchInput && allServicesContainer) {
            searchInput.addEventListener("input", function () {
                const searchTerm = searchInput.value.toLowerCase().trim();

                const filteredServices = allServices.filter(service =>
                    service.name.toLowerCase().includes(searchTerm) ||
                    service.service_id.toLowerCase().includes(searchTerm)
                );

                displayServices(
                    filteredServices,
                    allServicesContainer,
                    true
                );
            });
        }

    } catch (error) {
        console.error("Service loading error:", error);

        const message = "<p role='alert'>We couldn't load the services. Please try refreshing the page.</p>";

        if (featuredContainer) {
            featuredContainer.innerHTML = message;
        }

        if (allServicesContainer) {
            allServicesContainer.innerHTML = message;
        }
    }
}

function displayServices(services, container, allowBooking) {
    const serviceCount = document.getElementById("service-count");

    if (serviceCount) {
        const word = services.length === 1 ? "service" : "services";
        serviceCount.textContent = `Showing ${services.length} ${word}`;
    }

    if (services.length === 0) {
        container.innerHTML = "<p>No matching services found.</p>";
        return;
    }

    container.innerHTML = services.map(service => `
        <article class="service-card">
            <h3>${service.name}</h3>
            <p>Service ID: ${service.service_id}</p>
            <p>Duration: ${service.duration_min} minutes</p>
            <p>Price: ${service.price}</p>
            <p>Available time: ${service.available_slot}</p>
            ${allowBooking ? `
                <button type="button" class="primary-button book-button" data-service-id="${service.service_id}">
                    Book This Service
                </button>
            ` : `
                <a href="services.html" class="primary-button">View Services</a>
            `}
        </article>
    `).join("");
}

function openBooking(serviceId) {
    selectedService = allServices.find(
        service => service.service_id === serviceId
    );

    if (!selectedService) return;

    const dialog = document.getElementById("booking-dialog");
    const selectedServiceText = document.getElementById("selected-service");
    const bookingSlot = document.getElementById("booking-slot");
    const bookingForm = document.getElementById("booking-form");
    const bookingMessage = document.getElementById("booking-message");
    const confirmButton = document.getElementById("confirm-booking");

    if (!dialog || !selectedServiceText || !bookingSlot ||
        !bookingForm || !bookingMessage || !confirmButton) return;

    bookingForm.reset();

    selectedServiceText.textContent =
        `${selectedService.name} (${selectedService.service_id})`;

    bookingSlot.innerHTML = `
        <option value="${selectedService.available_slot}">
            ${selectedService.available_slot}
        </option>
    `;

    bookingMessage.textContent = "";
    confirmButton.disabled = false;

    dialog.showModal();
}

function closeBooking() {
    const dialog = document.getElementById("booking-dialog");
    const bookingForm = document.getElementById("booking-form");
    const bookingMessage = document.getElementById("booking-message");

    if (dialog instanceof HTMLDialogElement) {
        dialog.close();
    }

    if (bookingForm) {
        bookingForm.reset();
    }

    if (bookingMessage) {
        bookingMessage.textContent = "";
    }

    selectedService = null;
}

function confirmBooking(event) {
    event.preventDefault();

    const customerName = document.getElementById("customer-name");
    const customerEmail = document.getElementById("customer-email");
    const bookingSlot = document.getElementById("booking-slot");
    const bookingMessage = document.getElementById("booking-message");
    const confirmButton = document.getElementById("confirm-booking");

    if (!customerName || !customerEmail || !bookingSlot ||
        !bookingMessage || !confirmButton) return;

    if (!selectedService) {
        bookingMessage.textContent = "Please select a service first.";
        return;
    }

    if (!customerName.value.trim()) {
        bookingMessage.textContent = "Please enter your name.";
        customerName.focus();
        return;
    }

    const email = customerEmail.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!emailPattern.test(email)) {
        bookingMessage.textContent = "Please enter a valid email address.";
        customerEmail.focus();
        return;
    }

    if (!bookingSlot.value) {
        bookingMessage.textContent = "Please select an available time.";
        bookingSlot.focus();
        return;
    }

    bookingMessage.textContent =
        `Booking confirmed! ${customerName.value.trim()}, your practice booking for ${selectedService.name} is scheduled for ${bookingSlot.value}. No real booking or payment has been made.`;

    confirmButton.disabled = true;
}

const allServicesContainer = document.getElementById("all-services");

if (allServicesContainer) {
    allServicesContainer.addEventListener("click", function (event) {
        if (!(event.target instanceof Element)) return;

        const button = event.target.closest(".book-button");

        if (button instanceof HTMLButtonElement) {
            openBooking(button.dataset.serviceId || "");
        }
    });
}

const cancelButton = document.getElementById("cancel-booking");
const bookingForm = document.getElementById("booking-form");

if (cancelButton) {
    cancelButton.addEventListener("click", closeBooking);
}

if (bookingForm) {
    bookingForm.addEventListener("submit", confirmBooking);
}

loadServices();
