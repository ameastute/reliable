document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('lifeInsuranceForm');
    if (!form) return;

    lucide.createIcons();

    // --- CONFIGURATION ---
    // IMPORTANT: Replace these with your actual EmailJS credentials
    const EMAILJS_SERVICE_ID = 'service_50io2b3';
    const EMAILJS_TEMPLATE_ID = 'template_zrmae3v';
    const EMAILJS_PUBLIC_KEY = '1YnpzK8OoizD8E0Vy';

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

    // --- FORM DEFINITIONS ---
    const formFlowSteps = [
        { id: 'initial', title: 'Initial Step', desc: 'Select who to insure' },
        { id: 'coverage', title: 'Coverage Details', desc: 'Your desired plan' },
        { id: 'applicant', title: 'Applicant Details', desc: 'About the person to insure' },
        { id: 'health', title: 'Health Questions', desc: 'A few quick questions' },
        { id: 'contact', title: 'Financial & Contact', desc: 'Finalizing your request' }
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
        
        // Render any new icons that were just added to the DOM
        lucide.createIcons({ nodes: form.querySelectorAll('[data-lucide]') });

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

        form.addEventListener('change', (e) => {
            if (e.target.name === 'coverFor') {
                updateApplicantStepTitles(e.target.value === 'Someone Else');
            }
        });

        form.querySelectorAll('.range-slider').forEach(slider => {
            slider.addEventListener('input', (e) => {
                const targetInput = form.querySelector(`#${e.target.dataset.target}`);
                if (targetInput) targetInput.value = e.target.value;
            });
        });
        form.querySelectorAll('.range-value-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const targetSlider = form.querySelector(`#${e.target.dataset.target}`);
                if (targetSlider) {
                    const value = parseInt(e.target.value) || 0;
                    const max = parseInt(targetSlider.max);
                    if (value <= max) {
                        targetSlider.value = value;
                    }
                }
            });
        });
    }

    // --- UI & STEP LOGIC ---
    function updateApplicantStepTitles(isForSomeoneElse) {
        const applicantStepIndex = 2;
        const indicator = stepIndicators[applicantStepIndex];
        const step = formSteps[applicantStepIndex];
        
        if (indicator) {
            indicator.querySelector('.step-indicator-title').textContent = isForSomeoneElse ? "Applicant's Details" : "Your Details";
            indicator.querySelector('.step-indicator-desc').textContent = isForSomeoneElse ? "About the person to insure" : "A bit about you";
        }
        if (step) {
            step.querySelector('.form-step-title').textContent = isForSomeoneElse ? "Applicant's Details" : "Your Details";
        }
    }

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
            nextBtn.innerHTML = `Get My Quote <i data-lucide="send" class="h-4 w-4 ml-2"></i>`;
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
        const radioGroup = (label, name, options) => `
            <div class="form-field">
                <label class="form-field-label">${label}*</label>
                <div class="grid grid-cols-2 gap-4 mt-2 radio-label-group" id="group-${name}">
                    ${options.map(opt => `
                        <input type="radio" name="${name}" value="${opt.value}" id="${opt.id}" class="radio-input" required ${opt.checked ? 'checked' : ''}>
                        <label for="${opt.id}" class="radio-label ${opt.class || ''}">${opt.label}</label>
                    `).join('')}
                </div>
                <div id="error-${name}" class="error-message"></div>
            </div>`;
        
        const healthQuestions = [
            { name: 'health_diabetes', label: 'Does the applicant have diabetes?' },
            { name: 'health_pressure', label: 'Does the applicant have high blood pressure?' },
            { name: 'health_heart', label: 'Any history of heart conditions?' },
            { name: 'health_cancer', label: 'Any history of cancer?' }
        ];

        switch (id) {
            case 'initial': return `<h3 class="form-step-title">Initial Step</h3>${radioGroup('Who is this insurance for?', 'coverFor', [{id: 'coverYourself', value: 'Yourself', label: 'Yourself', checked: true}, {id: 'coverOther', value: 'Someone Else', label: 'Someone Else'}])}${radioGroup('How would you prefer to pay?', 'paymentFrequency', [{id: 'payAnnually', value: 'Annually', label: 'Annually', checked: true}, {id: 'payMonthly', value: 'Monthly', label: 'Monthly'}])}`;
            case 'coverage': return `<h3 class="form-step-title">Coverage Details</h3>${formField('How much coverage would you like? (AED)', 'coverageAmount', '<div class="range-slider-container"><input type="range" id="coverageSlider" data-target="coverageAmount" min="100000" max="5000000" step="50000" value="500000" class="range-slider"><input type="number" id="coverageAmount" name="coverageAmount" class="form-input range-value-input" min="100000" step="50000" value="500000"></div><p class="text-xs text-gray-500 mt-1">You can type a higher value if needed.</p>')}${formField('How long would you like to be protected for? (Years)', 'protectionLength', '<div class="range-slider-container"><input type="range" id="termSlider" data-target="protectionLength" min="5" max="30" step="1" value="10" class="range-slider"><input type="number" id="protectionLength" name="protectionLength" class="form-input range-value-input" min="5" step="1" value="10"></div><p class="text-xs text-gray-500 mt-1">You can type a higher value if needed.</p>')}`;
            case 'applicant': return `<h3 class="form-step-title">Your Details</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('Date of Birth', 'dob', '<input type="date" id="dob" name="dob" class="form-input" required>')}${formField('Gender', 'gender', '<select id="gender" name="gender" class="form-select" required><option value="">Select Gender</option><option>Male</option><option>Female</option></select>')}${formField('Height (cm)', 'height', '<input type="number" id="height" name="height" class="form-input" placeholder="e.g., 175" required>')}${formField('Weight (kg)', 'weight', '<input type="number" id="weight" name="weight" class="form-input" placeholder="e.g., 70" required>')}<div class="sm:col-span-2">${formField('Nationality', 'nationality', '<input type="text" id="nationality" name="nationality" class="form-input" placeholder="e.g., Emirati" required>')}</div><div class="sm:col-span-2">${radioGroup('Is the applicant a smoker?', 'smoker', [{id: 'smokerNo', value: 'No', label: '<i data-lucide="leaf"></i>No', class: 'smoker-no'}, {id: 'smokerYes', value: 'Yes', label: '<i data-lucide="cigarette"></i>Yes', class: 'smoker-yes'}])}</div></div>`;
            case 'health': return `<h3 class="form-step-title">Health Questions</h3><p class="text-gray-600 -mt-4 mb-6">Please answer the following questions honestly for the applicant.</p><div class="space-y-4">${healthQuestions.map(q => `<div class="health-question"><p>${q.label}</p><label class="toggle-switch"><input type="checkbox" name="${q.name}" value="Yes"><span class="toggle-slider"></span></label></div>`).join('')}</div>`;
            case 'contact': return `<h3 class="form-step-title">Financial & Contact Info</h3><div class="grid grid-cols-1 gap-y-1">${formField('Applicant\'s Annual Income (AED)', 'annualIncome', '<select id="annualIncome" name="annualIncome" class="form-select" required><option value="">Select income range</option><option>Less than 100,000</option><option>100,001 - 250,000</option><option>250,001 - 500,000</option><option>500,001 - 1,000,000</option><option>More than 1,000,000</option></select>')}${formField('Your Full Name', 'fullName', '<input type="text" id="fullName" name="fullName" class="form-input" required>')}${formField('Your Phone Number', 'phone', '<input type="tel" id="phone" name="phone" class="form-input" required>')}${formField('Your Email Address', 'email', '<input type="email" id="email" name="email" class="form-input" required>')}</div>`;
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
        currentStepEl.querySelectorAll('.radio-label-group.invalid').forEach(el => el.classList.remove('invalid'));

        const inputs = currentStepEl.querySelectorAll('input[required], select[required]');

        inputs.forEach(input => {
            const name = input.name;
            const errorEl = document.getElementById(`error-${name}`);
            let message = '';

            if (input.type === 'radio') {
                if (!document.querySelector(`input[name="${name}"]:checked`)) {
                    message = 'Please make a selection.';
                    const group = document.getElementById(`group-${name}`);
                    if(group) group.classList.add('invalid');
                }
            } else if (!input.value.trim()) {
                message = 'This field is required.';
            } else if (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value)) {
                message = 'Please enter a valid email address.';
            } else if (input.id === 'phone') {
                if (phoneInputInstance && !phoneInputInstance.isValidNumber()) {
                    message = 'Please enter a valid phone number.';
                }
            } else if (input.type === 'date') {
                const today = new Date();
                const birthDate = new Date(input.value);
                let age = today.getFullYear() - birthDate.getFullYear();
                const m = today.getMonth() - birthDate.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
                if (age < 18) {
                    message = 'Applicant must be at least 18 years old.';
                } else if (age > 65) {
                    message = 'Applicant must be 65 or younger.';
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
        return isValid;
    }

    function gatherFormData() {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        const params = {
            formType: 'Life Insurance',
            reply_to: data.email
        };

        const createInfoItem = (label, value) => {
            if (!value) return '';
            return `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c;"><div style="font-size: 12px; font-weight: 500; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">${label}</div><div style="font-size: 14px; font-weight: 600; color: #1f2937;">${value}</div></div>`;
        };
        
        const createSection = (title, icon, content) => `<div style="margin-bottom: 32px;"><div style="font-size: 18px; font-weight: 600; color: #592260; margin-bottom: 16px; display: flex; align-items: center; gap: 8px;"><span style="width: 4px; height: 20px; background: #00a89c; border-radius: 2px;"></span>${icon} ${title}</div>${content}</div>`;

        let detailsHtml = '';

        params.header_title = '🛡️ New Life Insurance Quote Request';
        params.header_subtitle = `A quote has been requested for: <strong>${data.coverFor}</strong>`;
        params.contact_name = data.fullName;
        params.email = data.email;
        params.phone = phoneInputInstance ? phoneInputInstance.getNumber() : data.phone;

        let coverageDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Coverage Amount', `AED ${parseInt(data.coverageAmount).toLocaleString()}`)}
            ${createInfoItem('Protection Term', `${data.protectionLength} Years`)}
            ${createInfoItem('Payment Frequency', data.paymentFrequency)}
        </div>`;
        detailsHtml += createSection('Coverage Details', '💰', coverageDetails);

        let applicantDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Date of Birth', data.dob)}
            ${createInfoItem('Gender', data.gender)}
            ${createInfoItem('Height', `${data.height} cm`)}
            ${createInfoItem('Weight', `${data.weight} kg`)}
            ${createInfoItem('Nationality', data.nationality)}
            ${createInfoItem('Smoker?', data.smoker)}
            ${createInfoItem('Annual Income (AED)', data.annualIncome)}
        </div>`;
        detailsHtml += createSection('Applicant Details', '👤', applicantDetails);

        const healthAnswers = [
            { q: 'Diabetes', a: data.health_diabetes },
            { q: 'High Blood Pressure', a: data.health_pressure },
            { q: 'Heart Conditions', a: data.health_heart },
            { q: 'Cancer History', a: data.health_cancer }
        ].map(item => createInfoItem(item.q, item.a || 'No')).join('');
        detailsHtml += createSection('Health Summary', '❤️', `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">${healthAnswers}</div>`);

        params.email_body = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Life Insurance Request</title></head><body style="margin:0;padding:0;box-sizing:border-box;font-family:'Inter',sans-serif;line-height:1.6;color:#1f2937;background-color:#f9fafb;"><div style="max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)"><div style="background:linear-gradient(135deg,#592260 0%,#00a89c 100%);color:#fff;padding:32px 24px;text-align:center"><h1 style="font-size:24px;font-weight:700;margin-bottom:8px">${params.header_title}</h1><p style="font-size:16px;opacity:.9">${params.header_subtitle}</p></div><div style="padding:32px 24px">${createSection('Contact Information','📞',`<div style="background:linear-gradient(135deg,#edf9f8 0%,#d9f2f0 100%);padding:20px;border-radius:8px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${createInfoItem('Name',params.contact_name)}${createInfoItem('Email',params.email)}<div style="grid-column:1/-1">${createInfoItem('Phone',params.phone)}</div></div></div>`)}${detailsHtml}<div style="background:linear-gradient(135deg,#eef8f7 0%,#d9f2f0 100%);padding:16px;border-radius:8px;border-left:4px solid #00a89c;margin:16px 0"><p style="color:#1f2937;font-weight:500;margin:0"><strong>⚠️ Action Required:</strong> Please contact the customer to provide a personalized quote.</p></div></div><div style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb"><p style="font-size:14px;color:#6b7280;margin-bottom:8px">This request was submitted via the website.</p><p style="font-size:14px;color:#6b7280">Generated by <span style="font-weight:600;color:#592260">Reliable Insurance Services</span></p></div></div></body></html>`;

        return params;
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        if (!validateStep(currentStep)) return;

        if (EMAILJS_SERVICE_ID === 'YOUR_SERVICE_ID' || EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID') {
            showCustomAlert('Configuration Needed', 'Please configure EmailJS credentials in the life-form.js file.', () => customAlertModal.classList.add('hidden'));
            return;
        }

        nextBtn.disabled = true;
        nextBtn.innerHTML = `<span class="loader"></span>Submitting...`;

        const templateParams = gatherFormData();

        try {
            await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
            const successHtml = `<div class="text-center py-10 flex flex-col items-center justify-center h-full"><i data-lucide="check-circle" class="h-20 w-20 text-green-500 mx-auto mb-4"></i><h2 class="text-2xl font-bold text-gray-800">Request Submitted!</h2><p class="text-gray-600 mt-2 max-w-md">Thank you. Our specialists will review your details and send a personalized quote to your email within 24 hours.</p><a href="index.html" class="btn-primary bg-[#592260] hover:bg-[#4d1b51] text-white font-bold py-3 px-8 rounded-lg inline-block mt-8">Back to Home</a></div>`;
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
