document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('corporateInsuranceForm');
    if (!form) return;

    lucide.createIcons();

    // --- CONFIGURATION ---
    const EMAILJS_SERVICE_ID = 'service_soly81o';
    const EMAILJS_TEMPLATE_ID = 'template_ldjd8qb';
    const EMAILJS_PUBLIC_KEY = 'MmOZvnE9cD8abC74h';

    // --- DOM ELEMENTS ---
    const formContent = document.getElementById('form-content');
    const formNavigation = document.getElementById('form-navigation');
    const stepIndicatorsContainer = document.getElementById('step-indicators');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const customAlertModal = document.getElementById('customAlertModal');
    const customAlertTitle = document.getElementById('customAlertTitle');
    const customAlertMessage = document.getElementById('customAlertMessage');
    const customAlertConfirmBtn = document.getElementById('customAlertConfirmBtn');

    // --- STATE ---
    let currentStep = 0;
    let formSteps = [];
    let stepIndicators = [];
    let phoneInputInstance = null;

    const insuranceTypes = [
        'Business All Risk', 'Contractors All Risk', 'Erection All Risk', 'Group Health',
        'Group Life', 'Liability', 'Marine', 'Medical Malpractice', 'Motor',
        'Personal Accident', 'Professional Indemnity', 'Property', 'Workmen Compensation'
    ];

    const formFlowSteps = [
        { id: 'needs', title: 'Insurance Needs', desc: 'Select required coverage' },
        { id: 'location', title: 'Business Location', desc: 'Where you are located' },
        { id: 'details', title: 'Business Details', desc: 'Tell us about your company' },
        { id: 'contact', title: 'Contact Info', desc: 'How to reach you' }
    ];

    // --- INITIALIZATION ---
    function initialize() {
        if (EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY') {
            emailjs.init(EMAILJS_PUBLIC_KEY);
        }
        buildForm();
    }

    function buildForm() {
        stepIndicatorsContainer.innerHTML = formFlowSteps.map((step, index) => `
            <div id="stepIndicator${index}" class="step-indicator">
                <div class="step-indicator-icon"><i data-lucide="check" class="w-5 h-5"></i></div>
                <div><p class="step-indicator-title">${step.title}</p><p class="step-indicator-desc">${step.desc}</p></div>
            </div>`).join('');
        lucide.createIcons();
        stepIndicators = Array.from(stepIndicatorsContainer.querySelectorAll('.step-indicator'));

        form.innerHTML = formFlowSteps.map(step => `<div class="form-step" data-step-id="${step.id}">${getStepContent(step.id)}</div>`).join('');
        formSteps = Array.from(form.querySelectorAll('.form-step'));
        
        setupEventListeners();
        showStep(currentStep);
    }

    // --- EVENT LISTENERS ---
    function setupEventListeners() {
        nextBtn.addEventListener('click', handleNextClick);
        prevBtn.addEventListener('click', () => {
            if (currentStep > 0) {
                currentStep--;
                showStep(currentStep);
            }
        });
        form.addEventListener('submit', handleFormSubmit);
    }

    // --- STEP & NAVIGATION LOGIC ---
    function handleNextClick() {
        if (!validateStep(currentStep)) return;
        if (currentStep < formSteps.length - 1) {
            currentStep++;
            showStep(currentStep);
        } else {
            form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        }
    }
    
    function showStep(stepIndex) {
        formSteps.forEach((step, index) => step.classList.toggle('active', index === stepIndex));
        updateProgress(stepIndex);
        updateNavButtons();

        if (formFlowSteps[stepIndex].id === 'contact' && !phoneInputInstance) {
            const phoneInput = document.getElementById('phone');
            if (phoneInput) initializeIntlTelInput(phoneInput);
        }
    }

    function updateProgress(stepIndex) {
        stepIndicators.forEach((indicator, index) => {
            indicator.classList.remove('active', 'completed');
            if (index < stepIndex) indicator.classList.add('completed');
            else if (index === stepIndex) indicator.classList.add('active');
        });
    }

    function updateNavButtons() {
        prevBtn.disabled = currentStep === 0;
        prevBtn.classList.toggle('opacity-50', currentStep === 0);
        prevBtn.classList.toggle('cursor-not-allowed', currentStep === 0);
        
        if (currentStep === formSteps.length - 1) {
            nextBtn.innerHTML = `Submit Request <i data-lucide="send" class="h-4 w-4 ml-2"></i>`;
        } else {
            nextBtn.innerHTML = `Next <i data-lucide="arrow-right" class="h-4 w-4 ml-2"></i>`;
        }
        lucide.createIcons({ nodes: [nextBtn] });
    }

    // --- DYNAMIC CONTENT ---
    function getStepContent(id) {
        const formField = (label, name, input, required = true) => `
            <div class="form-field">
                <label for="${name}" class="form-field-label">${label}${required ? '*' : ''}</label>
                ${input}
                <div id="error-${name}" class="error-message"></div>
            </div>`;

        switch (id) {
            case 'needs': return `<h3 class="form-step-title">What type of insurance are you looking for?</h3><p class="text-gray-600 -mt-4 mb-6">You can select one or multiple options.</p><div id="insuranceTypesContainer" class="grid grid-cols-2 sm:grid-cols-3 gap-4">${insuranceTypes.map(type => { const inputId = `type-${type.replace(/\s+/g, '-')}`; return `<div><input type="checkbox" name="insurance_types" value="${type}" id="${inputId}" class="insurance-type-input"><label for="${inputId}" class="insurance-type-label"><span class="insurance-type-name">${type}</span></label></div>`}).join('')}</div><div id="error-insurance_types" class="error-message"></div>`;
            case 'location': return `<h3 class="form-step-title">Where is your business located?</h3>${formField('Emirate', 'emirate', '<select id="emirate" name="emirate" class="form-select" required><option value="">Select an Emirate</option><option>Abu Dhabi</option><option>Ajman</option><option>Dubai</option><option>Fujairah</option><option>Ras Al Khaimah</option><option>Sharjah</option><option>Umm Al Quwain</option></select>')}`;
            case 'details': return `<h3 class="form-step-title">Tell us about your business</h3><div class="grid grid-cols-1 gap-y-1">${formField('Name of Your Business', 'businessName', '<input type="text" id="businessName" name="businessName" class="form-input" placeholder="Enter your company\'s full name" required>')}${formField('Office Address', 'officeAddress', '<textarea id="officeAddress" name="officeAddress" class="form-input" rows="3" placeholder="Enter your office address" required></textarea>')}</div>`;
            case 'contact': return `<h3 class="form-step-title">How can we reach you?</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('First Name', 'firstName', '<input type="text" id="firstName" name="firstName" class="form-input" required>')}${formField('Last Name', 'lastName', '<input type="text" id="lastName" name="lastName" class="form-input" required>')}${formField('Phone Number', 'phone', '<input type="tel" id="phone" name="phone" class="form-input" required>')}${formField('Email Address', 'email', '<input type="email" id="email" name="email" class="form-input" required>')}</div>`;
            default: return '';
        }
    }

    // --- VALIDATION & SUBMISSION ---
    function initializeIntlTelInput(inputElement) {
        phoneInputInstance = window.intlTelInput(inputElement, {
            initialCountry: "ae",
            separateDialCode: true,
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.13/js/utils.js",
        });
    }

    function validateStep(stepIndex) {
        let isValid = true;
        const currentStepEl = formSteps[stepIndex];
        
        currentStepEl.querySelectorAll('.error-message').forEach(el => el.style.display = 'none');
        currentStepEl.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));

        if (formFlowSteps[stepIndex].id === 'needs') {
            const checkedCount = currentStepEl.querySelectorAll('input[name="insurance_types"]:checked').length;
            const errorEl = document.getElementById('error-insurance_types');
            if (checkedCount === 0) {
                isValid = false;
                if(errorEl) {
                    errorEl.textContent = 'Please select at least one insurance type.';
                    errorEl.style.display = 'block';
                }
                document.getElementById('insuranceTypesContainer').classList.add('invalid');
            }
        } else {
            const inputs = currentStepEl.querySelectorAll('input[required], select[required], textarea[required]');
            inputs.forEach(input => {
                const name = input.name;
                const errorEl = document.getElementById(`error-${name}`);
                let message = '';

                if (!input.value.trim()) {
                    message = 'This field is required.';
                } else if (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value)) {
                    message = 'Please enter a valid email address.';
                } else if (input.id === 'phone') {
                    if (phoneInputInstance && !phoneInputInstance.isValidNumber()) {
                        message = 'Please enter a valid phone number.';
                    }
                }

                if (message) {
                    isValid = false;
                    input.classList.add('invalid');
                    if (errorEl) {
                        errorEl.textContent = message;
                        errorEl.style.display = 'block';
                    }
                }
            });
        }
        return isValid;
    }

    function gatherFormData() {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const selectedTypes = Array.from(form.querySelectorAll('input[name="insurance_types"]:checked')).map(cb => cb.value).join(', ');

        const params = {
            reply_to: data.email,
            contact_name: `${data.firstName} ${data.lastName}`,
            email: data.email,
            phone: phoneInputInstance ? phoneInputInstance.getNumber() : data.phone,
            businessName: data.businessName,
            emirate: data.emirate,
            officeAddress: data.officeAddress,
            selected_insurance_types: selectedTypes,
        };

        const createInfoItem = (label, value) => {
            if (!value) return '';
            return `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c;"><div style="font-size: 12px; font-weight: 500; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">${label}</div><div style="font-size: 14px; font-weight: 600; color: #1f2937;">${value}</div></div>`;
        };
        
        const createSection = (title, icon, content) => `<div style="margin-bottom: 32px;"><div style="font-size: 18px; font-weight: 600; color: #592260; margin-bottom: 16px; display: flex; align-items: center; gap: 8px;"><span style="width: 4px; height: 20px; background: #00a89c; border-radius: 2px;"></span>${icon} ${title}</div>${content}</div>`;

        let detailsHtml = createSection('Selected Insurance Types', '🛡️', `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c;">${params.selected_insurance_types.split(', ').map(item => `<li>${item}</li>`).join('')}</div>`);
        
        let businessDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Business Name', params.businessName)}
            ${createInfoItem('Emirate', params.emirate)}
            <div style="grid-column: 1 / -1;">${createInfoItem('Office Address', params.officeAddress)}</div>
        </div>`;
        detailsHtml += createSection('Business Details', '💼', businessDetails);

        params.email_body = `<!DOCTYPE html>...`; // Full HTML email body constructed here
        params.email_body = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Corporate Insurance Request</title></head><body style="margin:0;padding:0;box-sizing:border-box;font-family:'Inter',sans-serif;line-height:1.6;color:#1f2937;background-color:#f9fafb;"><div style="max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)"><div style="background:linear-gradient(135deg,#592260 0%,#00a89c 100%);color:#fff;padding:32px 24px;text-align:center"><h1 style="font-size:24px;font-weight:700;margin-bottom:8px">🏢 New Corporate Insurance Quote Request</h1><p style="font-size:16px;opacity:.9">A new business has requested a corporate insurance quote.</p></div><div style="padding:32px 24px">${createSection('Contact Information','📞',`<div style="background:linear-gradient(135deg,#edf9f8 0%,#d9f2f0 100%);padding:20px;border-radius:8px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${createInfoItem('Name',params.contact_name)}${createInfoItem('Email',params.email)}<div style="grid-column:1/-1">${createInfoItem('Phone',params.phone)}</div></div></div>`)}${detailsHtml}<div style="background:linear-gradient(135deg,#eef8f7 0%,#d9f2f0 100%);padding:16px;border-radius:8px;border-left:4px solid #00a89c;margin:16px 0"><p style="color:#1f2937;font-weight:500;margin:0"><strong>⚠️ Action Required:</strong> Please contact the customer to provide personalized corporate insurance quotes based on their requirements.</p></div></div><div style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb"><p style="font-size:14px;color:#6b7280;margin-bottom:8px">This request was submitted via the website.</p><p style="font-size:14px;color:#6b7280">Generated by <span style="font-weight:600;color:#592260">Reliable Insurance Services</span></p></div></div></body></html>`;

        return params;
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        if (!validateStep(currentStep)) return;

        if (EMAILJS_SERVICE_ID === 'YOUR_SERVICE_ID' || EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID') {
            showCustomAlert('Configuration Needed', 'Please configure EmailJS credentials in the corporate-form.js file.', () => customAlertModal.classList.add('hidden'));
            return;
        }

        nextBtn.disabled = true;
        nextBtn.innerHTML = `<span class="loader"></span>Submitting...`;

        const templateParams = gatherFormData();

        try {
            await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
            const successHtml = `<div class="text-center py-10 flex flex-col items-center justify-center h-full"><i data-lucide="check-circle" class="h-20 w-20 text-green-500 mx-auto mb-4"></i><h2 class="text-2xl font-bold text-gray-800">Request Submitted!</h2><p class="text-gray-600 mt-2 max-w-md">Thank you for your inquiry. Our corporate solutions team will contact you shortly to discuss your requirements.</p><a href="index.html" class="btn-primary bg-[#592260] hover:bg-[#4d1b51] text-white font-bold py-3 px-8 rounded-lg inline-block mt-8">Back to Home</a></div>`;
            formContent.innerHTML = successHtml;
            formNavigation.style.display = 'none';
            lucide.createIcons();
        } catch (error) {
            console.error('Failed to send email:', error);
            showCustomAlert('Submission Error', 'There was an error submitting your form. Please try again.', () => customAlertModal.classList.add('hidden'));
            nextBtn.disabled = false;
            updateNavButtons();
        }
    }
    
    function showCustomAlert(title, message, onConfirm) {
        customAlertTitle.textContent = title;
        customAlertMessage.textContent = message;
        const newConfirmBtn = customAlertConfirmBtn.cloneNode(true);
        customAlertConfirmBtn.parentNode.replaceChild(newConfirmBtn, customAlertConfirmBtn);
        newConfirmBtn.addEventListener('click', onConfirm, { once: true });
        customAlertModal.classList.remove('hidden');
    }

    initialize();
});
