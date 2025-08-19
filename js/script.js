/* ---- js/script.js ---- */

// --- Global Initializations ---
lucide.createIcons();

// --- Reusable Modal Functionality ---
const setupModal = (modalId, openButtonsSelector, closeBtnId) => {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const modalContent = modal.querySelector('.transform');
    const openBtns = document.querySelectorAll(openButtonsSelector);
    const closeBtn = document.getElementById(closeBtnId);

    const open = () => {
        modal.classList.remove('hidden');
        setTimeout(() => {
            if (modalContent) modalContent.classList.remove('scale-95', 'opacity-0');
        }, 50);
    };

    const close = () => {
        if (modalContent) modalContent.classList.add('scale-95', 'opacity-0');
        setTimeout(() => {
            modal.classList.add('hidden');
        }, 200);
    };

    openBtns.forEach(btn => {
        if (btn) btn.addEventListener('click', open);
    });

    if (closeBtn) closeBtn.addEventListener('click', close);

    modal.addEventListener('click', e => {
        if (e.target === modal) close();
    });

    document.addEventListener('keydown', e => {
        if (e.key === "Escape" && !modal.classList.contains('hidden')) close();
    });

    return { open, close };
};


// --- All scripts that need the page to be loaded go inside here ---
document.addEventListener('DOMContentLoaded', function() {

    // --- Header Scroll Effect ---
    const header = document.getElementById('mainHeader');
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // --- Mobile Menu ---
    const mobileMenuBtn = document.getElementById('mobileMenuBtn');
    const mobileMenu = document.getElementById('mobileMenu');
    if (mobileMenuBtn && mobileMenu) {
        mobileMenuBtn.addEventListener('click', () => {
            mobileMenu.classList.toggle('hidden');
        });
    }

    // --- Initialize All Modals ---
    setupModal('quoteModal', '#getQuoteBtnHeader, #getQuoteBtnHero, #getQuoteBtnMobile, #getQuoteBtnCta', 'closeQuoteModalBtn');
    setupModal('contactModal', '.contact-modal-trigger', 'closeContactModalBtn');
    const timedPopupControls = setupModal('timedPopupModal', null, 'closeTimedPopupBtn');


    // --- FAQ Accordion ---
    const accordionItems = document.querySelectorAll('.accordion-item');
    accordionItems.forEach(item => {
        const header = item.querySelector('.accordion-header');
        const content = item.querySelector('.accordion-content');
        const icon = item.querySelector('.accordion-icon');

        if (header && content) {
            header.addEventListener('click', () => {
                const isCurrentlyOpen = content.style.maxHeight;
                accordionItems.forEach(otherItem => {
                    if (otherItem !== item) {
                        const otherContent = otherItem.querySelector('.accordion-content');
                        const otherIcon = otherItem.querySelector('.accordion-icon');
                        if (otherContent) otherContent.style.maxHeight = null;
                        if (otherIcon) otherIcon.classList.remove('rotate-180');
                    }
                });
                if (isCurrentlyOpen) {
                    content.style.maxHeight = null;
                    if (icon) icon.classList.remove('rotate-180');
                } else {
                    content.style.maxHeight = content.scrollHeight + "px";
                    if (icon) icon.classList.add('rotate-180');
                }
            });
        }
    });

    // --- SCRIPT FOR MODAL CONTACT FORM ('contactForm') ---
    const modalForm = document.getElementById('contactForm');
    if (modalForm) {
        const modalPhoneInput = modalForm.querySelector("#phone");
        const modalIti = window.intlTelInput(modalPhoneInput, {
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.18/js/utils.js",
            initialCountry: "ae",
            preferredCountries: ['ae', 'sa', 'qa', 'kw', 'om', 'bh', 'in', 'us', 'gb']
        });

        modalForm.addEventListener('submit', function(event) {
            event.preventDefault();
            if (validateForm(modalForm, modalIti)) {
                sendModalEmail(modalForm, modalIti);
            }
        });
    }
    
    // --- SCRIPT FOR TIMED POPUP FORM ('timedPopupForm') ---
    const timedPopupForm = document.getElementById('timedPopupForm');
    if (timedPopupForm) {
        const popupPhoneInput = timedPopupForm.querySelector("#popupPhone");
        const popupIti = window.intlTelInput(popupPhoneInput, {
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.18/js/utils.js",
            initialCountry: "ae",
            preferredCountries: ['ae', 'sa', 'qa', 'kw', 'om', 'bh', 'in', 'us', 'gb']
        });

        timedPopupForm.addEventListener('submit', function(event) {
            event.preventDefault();
            if (validateForm(timedPopupForm, popupIti)) {
                sendPopupEmail(timedPopupForm, popupIti);
            }
        });
    }


    // --- SCRIPT FOR DEDICATED CONTACT PAGE FORM ('contactPageForm') ---
    const contactPageForm = document.getElementById('contactPageForm');
    if (contactPageForm) {
        const pagePhoneInput = contactPageForm.querySelector("#pagePhone");
        const pageIti = window.intlTelInput(pagePhoneInput, {
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.18/js/utils.js",
            initialCountry: "ae",
            preferredCountries: ['ae', 'sa', 'qa', 'kw', 'om', 'bh', 'in', 'us', 'gb']
        });

        contactPageForm.addEventListener('submit', function(event) {
            event.preventDefault();
            if (validateForm(contactPageForm, pageIti)) {
                sendContactPageEmail(contactPageForm, pageIti);
            }
        });
    }

    // --- BRANDING V3.1: Intersection Observer for Journey Section Animations ---
    const journeySection = document.getElementById('journeySection');
    const journeyTimeline = document.getElementById('journeyTimeline');

    if (journeySection) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    journeySection.classList.add('is-visible');
                    if(journeyTimeline) {
                        journeyTimeline.classList.add('is-visible');
                    }
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.2 });
        observer.observe(journeySection);
    }

    // --- TIMED POPUP LOGIC ---
    function handleTimedPopup() {
        const popupLastShown = localStorage.getItem('popupLastShown');
        const currentTime = new Date().getTime();
        const twoHours = 2 * 60 * 60 * 1000;

        if (!popupLastShown || (currentTime - popupLastShown > twoHours)) {
            setTimeout(() => {
                if(timedPopupControls) timedPopupControls.open();
                localStorage.setItem('popupLastShown', currentTime);
            }, 3000);
        }
    }
    handleTimedPopup();


    // --- UNIVERSAL HELPER FUNCTIONS FOR FORM VALIDATION & SUBMISSION ---

    document.querySelectorAll('form[novalidate] [required]').forEach(field => {
        field.addEventListener('blur', function() {
            validateField(this);
        });
    });

    // --- CORRECTED VALIDATION LOGIC ---
    function validateField(field) {
        if (!field) return false;

        const isRequired = field.hasAttribute('required');
        const value = field.value.trim();

        if (isRequired && value === '') {
            setError(field, `${getFieldName(field)} is required.`);
            return false;
        }
        
        if (field.type === 'email' && value !== '' && !isValidEmail(value)) {
            setError(field, 'Please enter a valid email address.');
            return false;
        }
        
        clearError(field);
        return true;
    }

    function validateForm(form, itiInstance) {
        let isFormValid = true;
        const fieldsToValidate = form.querySelectorAll('input[required], select[required]');

        fieldsToValidate.forEach(field => {
            if (!validateField(field)) {
                isFormValid = false;
            }
        });

        const phoneInput = itiInstance ? itiInstance.input : null;
        if (phoneInput && phoneInput.hasAttribute('required')) {
            if (phoneInput.value.trim() !== '' && !itiInstance.isValidNumber()) {
                isFormValid = false;
                setError(phoneInput, "Please enter a complete and valid mobile number.");
            } else {
                // If the field is valid or not required, clear potential errors
                // The required check is handled by validateField
                if(itiInstance.isValidNumber()) {
                   clearError(phoneInput);
                }
            }
        }

        return isFormValid;
    }


    // --- EMAIL FUNCTIONS ---

    // For the original 'Contact an Expert' modal
    function sendModalEmail(form, itiInstance) {
        const submitBtn = form.querySelector('.btn-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';

        const serviceID = 'service_soly81o';
        const templateID = 'template_ldjd8qb';
        const publicKey = 'MmOZvnE9cD8abC74h';

        const fullName = form.querySelector('#fullName').value;
        const email = form.querySelector('#email').value;
        const phone = itiInstance.getNumber();
        const insuranceService = form.querySelector('#insuranceService').value;
        const message = form.querySelector('#message').value;

        const emailBody = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 20px auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #592260; color: #ffffff; padding: 25px; text-align: center;"><h1 style="margin: 0; font-size: 24px;">New Consultant Request</h1></div>
                <div style="padding: 30px;">
                    <p style="font-size: 16px;">A new request has been submitted through the website's pop-up form.</p>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 25px;">
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Full Name</td><td style="padding: 12px 15px;">${fullName}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Email Address</td><td style="padding: 12px 15px;">${email}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Mobile Number</td><td style="padding: 12px 15px;">${phone}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Service of Interest</td><td style="padding: 12px 15px;">${insuranceService}</td></tr>
                    </table>
                    ${message ? `<div style="background-color: #f9f9f9; border-left: 4px solid #00a89c; padding: 15px; margin-top: 25px;"><p style="margin: 0; font-weight: bold; color: #592260;">Message from User:</p><p style="margin: 0; white-space: pre-wrap;">${message}</p></div>` : ''}
                </div>
                <div style="background-color: #f1f1f1; text-align: center; padding: 20px; font-size: 12px; color: #888888;">This is an automated notification from reliableinsurance.ae</div>
            </div>`;

        const templateParams = { fullName, email, email_body: emailBody };

        emailjs.send(serviceID, templateID, templateParams, publicKey)
            .then(() => {
                alert('Request sent successfully!');
                form.reset();
                itiInstance.setCountry("ae");
                document.getElementById('closeContactModalBtn').click();
            }, (error) => {
                alert('Failed to send request. Error: ' + JSON.stringify(error));
            }).finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Request';
            });
    }
    
    // NEW function for the Timed Popup
    function sendPopupEmail(form, itiInstance) {
        const submitBtn = form.querySelector('.btn-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';

        const serviceID = 'service_soly81o';
        const templateID = 'template_9j4zbqn';
        const publicKey = 'MmOZvnE9cD8abC74h';

        const fullName = form.querySelector('#popupFullName').value;
        const email = form.querySelector('#popupEmail').value;
        const phone = itiInstance.getNumber();
        const insuranceService = form.querySelector('#popupInsuranceService').value;

        const emailBody = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 20px auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #592260; color: #ffffff; padding: 25px; text-align: center;"><h1 style="margin: 0; font-size: 24px;">New Callback Request (reliableinsurance.ae)</h1></div>
                <div style="padding: 30px;">
                    <p style="font-size: 16px;">A new request has been submitted through the website's timed pop-up form.</p>
                    <table style="width: 100%; border-collapse: collapse; margin-top: 25px;">
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Full Name</td><td style="padding: 12px 15px;">${fullName}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Email Address</td><td style="padding: 12px 15px;">${email || 'Not provided'}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Mobile Number</td><td style="padding: 12px 15px;">${phone}</td></tr>
                        <tr style="border-bottom: 1px solid #eeeeee;"><td style="padding: 12px 15px; font-weight: bold; color: #592260; background-color: #f3e9f4; width: 35%;">Service of Interest</td><td style="padding: 12px 15px;">${insuranceService || 'Not Specified'}</td></tr>
                    </table>
                </div>
                <div style="background-color: #f1f1f1; text-align: center; padding: 20px; font-size: 12px; color: #888888;">This is an automated notification from reliableinsurance.ae</div>
            </div>`;

        const templateParams = { fullName, email, email_body: emailBody };

        emailjs.send(serviceID, templateID, templateParams, publicKey)
            .then(() => {
                alert('Request sent successfully! We will call you back shortly.');
                form.reset();
                itiInstance.setCountry("ae");
                document.getElementById('closeTimedPopupBtn').click();
            }, (error) => {
                alert('Failed to send request. Error: ' + JSON.stringify(error));
            }).finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Request a Callback';
            });
    }

    // For the dedicated Contact Page
    function sendContactPageEmail(form, itiInstance) {
        const submitBtn = form.querySelector('.btn-submit');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';

        const serviceID = 'service_soly81o';
        const templateID = 'template_ldjd8qb';
        const publicKey = 'MmOZvnE9cD8abC74h';
        
        const fullName = form.querySelector('#pageFullName').value;
        const email = form.querySelector('#pageEmail').value;
        const phone = itiInstance.getNumber();
        const subject = form.querySelector('#pageSubject').value;
        const message = form.querySelector('#pageMessage').value;

        const emailBody = `...`; // Your original contact page email body

        const templateParams = { fullName, email, phone, subject, message_body: message, email_body: emailBody };

        emailjs.send(serviceID, templateID, templateParams, publicKey)
            .then(() => {
                alert('Your message has been sent successfully!');
                form.reset();
                itiInstance.setCountry("ae");
            }, (error) => {
                alert('Failed to send the message. Error: ' + JSON.stringify(error));
            }).finally(() => {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Send Message';
            });
    }
    
    // --- Helper functions for validation ---
    function isValidEmail(email) {
        const regex = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
        return regex.test(String(email).toLowerCase());
    }

    function setError(field, message) {
        if (!field) return;
        const formGroup = field.closest('.form-group');
        if (!formGroup) return;

        const errorMessage = formGroup.querySelector('.error-message');
        field.classList.add('is-invalid');
        if (errorMessage) errorMessage.textContent = message;
        formGroup.classList.add('is-invalid');
    }

    function clearError(field) {
        if (!field) return;
        const formGroup = field.closest('.form-group');
        if (!formGroup) return;
        
        field.classList.remove('is-invalid');
        formGroup.classList.remove('is-invalid');
    }

    function getFieldName(field) {
        const label = document.querySelector(`label[for="${field.id}"]`);
        return label ? label.textContent.replace('(Optional)', '').trim() : 'This field';
    }
});
