document.addEventListener('DOMContentLoaded', () => {
    const formContainer = document.getElementById('healthInsuranceForm');
    if (!formContainer) return;

    lucide.createIcons();

    // --- CONFIGURATION ---
    // IMPORTANT: Replace these with your actual EmailJS credentials
    const EMAILJS_SERVICE_ID = 'service_xbwy714';
    const EMAILJS_TEMPLATE_ID = 'template_kn13b3k';
    const EMAILJS_PUBLIC_KEY = 'xxKOOFnA8JAAQDbeA';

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
    let formType = null; // 'corporate' or 'individual'
    let phoneInputInstances = {}; // To store intl-tel-input instances
    let currentMemberSubStep = 1; // For individual form member navigation

    // --- FORM DEFINITIONS ---
    const corporateSteps = [
        { id: 'corp-details', title: 'Company Details', desc: 'Basic company info' },
        { id: 'corp-employees', title: 'Employee Info', desc: 'Categorize your team' },
        { id: 'corp-contact', title: 'Contact Person', desc: 'How we can reach you' }
    ];

    const individualSteps = [
        { id: 'ind-setup', title: 'Initial Step', desc: 'Who needs insurance?' },
        { id: 'ind-members', title: 'Member Details', desc: 'Tell us about them' },
        { id: 'ind-plan', title: 'Plan Preferences', desc: 'Customize your coverage' },
        { id: 'ind-contact', title: 'Contact Details', desc: 'Finalizing your request' }
    ];
    
    // --- INITIALIZATION ---
    function initialize() {
        if (EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY') {
            emailjs.init(EMAILJS_PUBLIC_KEY);
        }
        renderInitialChoice();
    }
    
    function renderInitialChoice() {
        // Reset state for a fresh start
        currentStep = 0;
        formType = null;
        phoneInputInstances = {};
        currentMemberSubStep = 1;
        formNavigation.classList.add('hidden');
        stepIndicatorsContainer.innerHTML = '';

        // Display the initial choice buttons
        formContainer.innerHTML = `
            <div class="form-step active">
                <h3 class="form-step-title">Who are you getting insurance for?</h3>
                <p class="text-gray-600 mb-6 -mt-4">Select an option to begin your quote request.</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-4">
                    <button type="button" id="selectCorporate" class="plan-selection-box">
                        <i data-lucide="building-2" class="w-10 h-10"></i>
                        <span class="plan-selection-box-title">For My Company</span>
                        <p class="text-sm text-gray-500 mt-1">Corporate Plans</p>
                    </button>
                    <button type="button" id="selectIndividual" class="plan-selection-box">
                        <i data-lucide="user" class="w-10 h-10"></i>
                        <span class="plan-selection-box-title">For Myself / Family</span>
                        <p class="text-sm text-gray-500 mt-1">Individual Plans</p>
                    </button>
                </div>
            </div>`;
        lucide.createIcons();
        
        document.getElementById('selectCorporate').addEventListener('click', () => setupForm('corporate'));
        document.getElementById('selectIndividual').addEventListener('click', () => setupForm('individual'));
    }

    function setupForm(type) {
        formType = type;
        currentMemberSubStep = 1;
        const steps = type === 'corporate' ? corporateSteps : individualSteps;
        
        // Build Step Indicators
        stepIndicatorsContainer.innerHTML = steps.map((step, index) => `
            <div id="stepIndicator${index}" class="step-indicator">
                <div class="step-indicator-icon"><i data-lucide="check" class="w-5 h-5"></i></div>
                <div><p class="step-indicator-title">${step.title}</p><p class="step-indicator-desc">${step.desc}</p></div>
            </div>`).join('');
        lucide.createIcons();
        stepIndicators = Array.from(stepIndicatorsContainer.querySelectorAll('.step-indicator'));

        // Build Form Steps
        formContainer.innerHTML = steps.map(step => `<div class="form-step" data-step-id="${step.id}">${getStepContent(step.id)}</div>`).join('');
        
        formSteps = Array.from(formContainer.querySelectorAll('.form-step'));
        formNavigation.classList.remove('hidden');
        
        setupDynamicEventListeners();
        showStep(0);
    }

    // --- EVENT LISTENERS ---
    function setupDynamicEventListeners() {
        nextBtn.addEventListener('click', handleNextClick);
        prevBtn.addEventListener('click', handlePrevClick);
        formContainer.addEventListener('submit', handleFormSubmit);

        if (formType === 'corporate') {
            const categorizeCheckbox = document.getElementById('categorizeCheckbox');
            if(categorizeCheckbox) categorizeCheckbox.addEventListener('change', handleCategorizeToggle);
        }
        if (formType === 'individual') {
            const numMembersInput = document.getElementById('numMembers');
            if(numMembersInput) numMembersInput.addEventListener('input', generateMemberForms);
        }
    }

    // --- STEP & NAVIGATION LOGIC ---
    function handlePrevClick() {
        const currentStepId = formSteps[currentStep].dataset.stepId;

        if (currentStepId === 'ind-members' && currentMemberSubStep > 1) {
            currentMemberSubStep--;
            showMemberSubStep(currentMemberSubStep);
        } else {
            currentStep--;
            showStep(currentStep);
        }
    }

    function handleNextClick() {
        const currentStepId = formSteps[currentStep].dataset.stepId;

        if (currentStepId === 'ind-members') {
            const numMembers = parseInt(document.getElementById('numMembers').value) || 0;
            if (numMembers === 0) {
                currentStep++;
                showStep(currentStep);
                return;
            }

            if (!validateMemberSubStep(currentMemberSubStep)) {
                return;
            }

            if (currentMemberSubStep < numMembers) {
                currentMemberSubStep++;
                showMemberSubStep(currentMemberSubStep);
                return; 
            }
        }

        if (!validateStep(currentStep)) return;

        if (currentStep === formSteps.length - 1) {
            formContainer.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
        } else {
            currentStep++;
            showStep(currentStep);
        }
    }
    
    function showStep(stepIndex) {
        formSteps.forEach((step, index) => step.classList.toggle('active', index === stepIndex));
        updateProgress(stepIndex);
        updateNavButtons();
        
        const currentStepId = formSteps[stepIndex].dataset.stepId;
        if (currentStepId === 'ind-members') {
            currentMemberSubStep = 1;
            generateMemberForms();
            showMemberSubStep(1);
        }
        
        const phoneInput = formSteps[stepIndex].querySelector('.phone-input');
        if (phoneInput && !phoneInputInstances[phoneInput.id]) {
            initializeIntlTelInput(phoneInput);
        }
    }

    function updateProgress(stepIndex) {
        stepIndicators.forEach((indicator, index) => {
            indicator.classList.remove('active', 'completed');
            if (index < stepIndex) {
                indicator.classList.add('completed');
            } else if (index === stepIndex) {
                indicator.classList.add('active');
            }
        });
    }

    function updateNavButtons() {
        prevBtn.disabled = currentStep === 0 && currentMemberSubStep === 1;
        prevBtn.classList.toggle('opacity-50', currentStep === 0 && currentMemberSubStep === 1);
        prevBtn.classList.toggle('cursor-not-allowed', currentStep === 0 && currentMemberSubStep === 1);
        
        if (currentStep === formSteps.length - 1) {
            nextBtn.innerHTML = `Get Quote <i data-lucide="send" class="h-4 w-4 ml-2"></i>`;
        } else {
            nextBtn.innerHTML = `Next <i data-lucide="arrow-right" class="h-4 w-4 ml-2"></i>`;
        }
        lucide.createIcons({ nodes: [nextBtn] });
    }

    // --- DYNAMIC CONTENT & HTML GENERATION ---
    function getStepContent(id) {
        const formField = (label, name, input, required = false) => `
            <div class="form-field">
                <label for="${name}" class="form-field-label">${label}${required ? '*' : ''}</label>
                ${input}
                <div id="error-${name}" class="error-message"></div>
            </div>`;

        switch (id) {
            case 'corp-details': return `<h3 class="form-step-title">Company Details</h3>${formField('Emirate of Establishment', 'emirate', `<select id="emirate" name="emirate" class="form-select" required><option value="">Select Emirate</option><option>Abu Dhabi</option><option>Dubai</option><option>Sharjah</option><option>Ajman</option><option>Umm Al Quwain</option><option>Ras Al Khaimah</option><option>Fujairah</option></select>`, true)}${formField('Company Name', 'companyName', '<input type="text" id="companyName" name="companyName" class="form-input" required>', true)}`;
            case 'corp-employees': return `<h3 class="form-step-title">Employee Information</h3>${formField('Total Number of Employees', 'totalEmployees', '<input type="number" id="totalEmployees" name="totalEmployees" class="form-input" placeholder="e.g., 10" required min="1">', true)}<div class="flex items-center mt-4"><input type="checkbox" id="categorizeCheckbox" class="h-4 w-4 rounded text-primary focus:ring-primary"><label for="categorizeCheckbox" class="ml-2 text-gray-700 text-sm">Categorize employees for a more accurate quote?</label></div><div id="categoriesContainer" class="hidden mt-4"></div>`;
            case 'corp-contact': return `<h3 class="form-step-title">Contact Person</h3>${formField('Contact Person Name', 'contactName', '<input type="text" id="contactName" name="contactName" class="form-input" required>', true)}${formField('Email', 'email', '<input type="email" id="email" name="email" class="form-input" required>', true)}${formField('Phone Number', 'phone', '<input type="tel" id="corp-phone" name="phone" class="form-input phone-input" required>', true)}`;
            case 'ind-setup': return `<h3 class="form-step-title">Initial Step</h3>${formField('Emirate of Visa Issuance', 'visaEmirate', `<select id="visaEmirate" name="visaEmirate" class="form-select" required><option value="">Select Emirate</option><option>Abu Dhabi</option><option>Dubai</option><option>Sharjah</option><option>Ajman</option><option>Umm Al Quwain</option><option>Ras Al Khaimah</option><option>Fujairah</option></select>`, true)}${formField('Insurance for', 'insuranceFor', `<select id="insuranceFor" name="insuranceFor" class="form-select" required><option value="">Select an option</option><option value="self_dependants">Self & Dependants</option><option value="dependants_only">Dependants Only</option><option value="employee">Employee</option><option value="domestic_worker">Domestic Worker</option></select>`, true)}${formField('Number of Members to Insure', 'numMembers', '<input type="number" id="numMembers" name="numMembers" class="form-input" placeholder="e.g., 3" required min="1">', true)}`;
            case 'ind-members': return `<h3 class="form-step-title">Member Details</h3><div id="memberFormsContainer"><p id="member-status" class="text-center font-semibold mb-4"></p></div>`;
            case 'ind-plan': return `<h3 class="form-step-title">Plan Preferences</h3><p class="text-gray-600 mb-4 -mt-4">Tell us what you'd like in your plan.</p>${formField('Network Coverage', 'network', `<select name="network" class="form-select"><option>UAE Only</option><option>GCC</option><option>Worldwide (excluding USA/Canada)</option><option>Worldwide</option></select>`)}${formField('Annual Benefit Limit', 'benefitLimit', `<select name="benefitLimit" class="form-select"><option>Up to AED 150,000</option><option>Up to AED 250,000</option><option>Up to AED 1 Million</option><option>Higher Limits</option></select>`)}<div class="sm:col-span-2"><label class="form-field-label">Optional Benefits</label><div class="space-y-2 mt-2"><div class="flex items-center"><input type="checkbox" name="dental" id="dental" class="h-4 w-4 rounded"><label for="dental" class="ml-2 text-sm">Dental</label></div><div class="flex items-center"><input type="checkbox" name="optical" id="optical" class="h-4 w-4 rounded"><label for="optical" class="ml-2 text-sm">Optical</label></div></div></div>`;
            case 'ind-contact': return `<h3 class="form-step-title">Your Contact Details</h3>${formField('Full Name', 'fullName', '<input type="text" id="fullName" name="fullName" class="form-input" required>', true)}${formField('Email', 'email', '<input type="email" id="email" name="email" class="form-input" required>', true)}${formField('Phone Number', 'phone', '<input type="tel" id="ind-phone" name="phone" class="form-input phone-input" required>', true)}`;
            default: return '';
        }
    }

    function handleCategorizeToggle(e) {
        const container = document.getElementById('categoriesContainer');
        container.classList.toggle('hidden', !e.target.checked);
        if (e.target.checked && container.innerHTML === '') {
            container.innerHTML = `<div id="categoryRows"></div><button type="button" id="addCategoryBtn" class="text-sm font-semibold text-primary hover:text-indigo-700 mt-2">+ Add Another Category</button><div id="error-categories" class="error-message"></div>`;
            addCategoryRow();
            document.getElementById('addCategoryBtn').addEventListener('click', addCategoryRow);
        }
    }

    function addCategoryRow() {
        const row = document.createElement('div');
        row.className = 'category-row';
        row.innerHTML = `<div><label class="form-field-label">Category Name*</label><input type="text" class="form-input category-name" placeholder="e.g., Office Staff" required></div><div><label class="form-field-label">Count*</label><input type="number" class="form-input category-count" placeholder="e.g., 5" min="1" required></div><button type="button" class="remove-category-btn"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`;
        document.getElementById('categoryRows').appendChild(row);
        lucide.createIcons({ nodes: [row.querySelector('.remove-category-btn')] });
        row.querySelector('.remove-category-btn').addEventListener('click', () => row.remove());
    }

    function generateMemberForms() {
        const num = parseInt(document.getElementById('numMembers').value) || 0;
        const container = document.getElementById('memberFormsContainer');
        if (!container) return;
        const statusEl = container.querySelector('#member-status') || document.createElement('p');
        statusEl.id = 'member-status';
        statusEl.className = 'text-center font-semibold mb-4';
        container.innerHTML = '';
        container.appendChild(statusEl);
        if (num <= 0) {
            container.innerHTML += '<p class="text-gray-500 text-center">Please go back and enter a valid number of members.</p>';
            return;
        }
        const insuranceFor = document.getElementById('insuranceFor')?.value;
        const showRelationship = insuranceFor === 'self_dependants' || insuranceFor === 'dependants_only';
        const formField = (label, name, input, required = false) => `<div class="form-field"><label for="${name}" class="form-field-label">${label}${required ? '*' : ''}</label>${input}<div id="error-${name}" class="error-message"></div></div>`;
        for (let i = 1; i <= num; i++) {
            const card = document.createElement('div');
            card.className = 'member-details-card';
            card.dataset.memberIndex = i;
            card.style.display = 'none';
            card.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField(`Date of Birth`, `member_${i}_dob`, `<input type="date" id="member_${i}_dob" name="member_${i}_dob" class="form-input" required>`, true)}${formField(`Gender`, `member_${i}_gender`, `<select id="member_${i}_gender" name="member_${i}_gender" class="form-select" required><option value="">Select</option><option>Male</option><option>Female</option></select>`, true)}${formField(`Marital Status`, `member_${i}_marital`, `<select id="member_${i}_marital" name="member_${i}_marital" class="form-select" required><option value="">Select</option><option>Single</option><option>Married</option></select>`, true)}${showRelationship ? formField(`Relationship`, `member_${i}_relation`, `<input type="text" id="member_${i}_relation" name="member_${i}_relation" class="form-input" placeholder="e.g., Self, Spouse, Son" required>`, true) : ''}</div>`;
            container.appendChild(card);
        }
    }

    function showMemberSubStep(subStep) {
        const numMembers = parseInt(document.getElementById('numMembers').value) || 0;
        if (numMembers === 0) return;
        const statusEl = document.getElementById('member-status');
        if (statusEl) {
            statusEl.textContent = `Member ${subStep} of ${numMembers}`;
        }
        document.querySelectorAll('.member-details-card').forEach(card => {
            card.style.display = 'none';
        });
        const currentCard = document.querySelector(`.member-details-card[data-member-index="${subStep}"]`);
        if (currentCard) {
            currentCard.style.display = 'block';
        }
        updateNavButtons();
    }

    // --- PHONE INPUT & VALIDATION ---
    function initializeIntlTelInput(inputElement) {
        phoneInputInstances[inputElement.id] = window.intlTelInput(inputElement, {
            initialCountry: "ae",
            separateDialCode: true,
            utilsScript: "https://cdnjs.cloudflare.com/ajax/libs/intl-tel-input/17.0.13/js/utils.js",
        });
    }

    function validateMemberSubStep(subStep) {
        let isValid = true;
        const memberCard = document.querySelector(`.member-details-card[data-member-index="${subStep}"]`);
        if (!memberCard) return false;
        memberCard.querySelectorAll('.error-message').forEach(el => el.style.display = 'none');
        memberCard.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
        const inputs = memberCard.querySelectorAll('input[required], select[required]');
        inputs.forEach(input => {
            const name = input.name || input.id;
            const errorEl = memberCard.querySelector(`#error-${name}`);
            let message = '';
            if (!input.value.trim()) {
                message = 'This field is required.';
            } else if (input.type === 'date' && new Date(input.value) > new Date()) {
                message = 'Date cannot be in the future.';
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

    function validateStep(stepIndex) {
        let isValid = true;
        const currentStepEl = formSteps[stepIndex];
        currentStepEl.querySelectorAll('.error-message').forEach(el => el.style.display = 'none');
        currentStepEl.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));
        const inputs = currentStepEl.querySelectorAll('input[required], select[required]');
        inputs.forEach(input => {
            const name = input.name || input.id;
            const errorEl = document.getElementById(`error-${name}`);
            let message = '';
            if (!input.value.trim()) {
                message = 'This field is required.';
            } else if (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value)) {
                message = 'Please enter a valid email address.';
            } else if (input.type === 'tel') {
                const iti = phoneInputInstances[input.id];
                if (iti && !iti.isValidNumber()) {
                    message = 'Please enter a valid phone number.';
                }
            } else if (input.type === 'number' && input.min && parseInt(input.value) < parseInt(input.min)) {
                 message = `Value must be at least ${input.min}.`;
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
        // Special validation for employee categorization
        if (formType === 'corporate' && formSteps[stepIndex].dataset.stepId === 'corp-employees' && document.getElementById('categorizeCheckbox').checked) {
            const total = parseInt(document.getElementById('totalEmployees').value) || 0;
            let categorizedTotal = 0;
            document.querySelectorAll('.category-count').forEach(input => {
                categorizedTotal += parseInt(input.value) || 0;
            });
            if (total !== categorizedTotal) {
                isValid = false;
                const errorEl = document.getElementById('error-categories');
                if (errorEl) {
                    errorEl.textContent = `The sum of categorized employees (${categorizedTotal}) must match the total (${total}).`;
                    errorEl.style.display = 'block';
                }
            }
        }
        return isValid;
    }

    // --- DATA COLLECTION & SUBMISSION ---
    function gatherFormData() {
        const formData = new FormData(formContainer);
        const data = Object.fromEntries(formData.entries());
        const params = {
            formType: formType === 'corporate' ? 'Corporate Health Insurance' : 'Individual Health Insurance',
            reply_to: data.email
        };
        const createInfoItem = (label, value, fullWidth = false) => {
            if (!value) return '';
            return `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c; ${fullWidth ? 'grid-column: 1 / -1;' : ''}"><div style="font-size: 12px; font-weight: 500; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">${label}</div><div style="font-size: 14px; font-weight: 600; color: #1f2937;">${value}</div></div>`;
        };
        const createSection = (title, icon, content) => `<div style="margin-bottom: 32px;"><div style="font-size: 18px; font-weight: 600; color: #592260; margin-bottom: 16px; display: flex; align-items: center; gap: 8px;"><span style="content: ''; width: 4px; height: 20px; background: #00a89c; border-radius: 2px;"></span>${icon} ${title}</div>${content}</div>`;
        let detailsHtml = '';
        if (formType === 'corporate') {
            params.header_title = '🏢 New Corporate Health Insurance Quote Request';
            params.header_subtitle = 'A new business has requested a corporate Health insurance quote.';
            params.contact_name = data.contactName;
            params.email = data.email;
            const phoneITI = phoneInputInstances['corp-phone'];
            params.phone = phoneITI ? phoneITI.getNumber() : data.phone;
            let businessDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">${createInfoItem('Business Name', data.companyName, true)}${createInfoItem('Emirate', data.emirate)}${createInfoItem('Total Employees', data.totalEmployees)}</div>`;
            detailsHtml += createSection('Business Details', '💼', businessDetails);
            if (document.getElementById('categorizeCheckbox').checked) {
                let categoriesHtml = '<ul style="list-style-position: inside; padding-left: 10px;">';
                document.querySelectorAll('.category-row').forEach(row => {
                    const name = row.querySelector('.category-name').value;
                    const count = row.querySelector('.category-count').value;
                    if (name && count) {
                        categoriesHtml += `<li style="margin-bottom: 5px;"><strong>${name}:</strong> ${count} employees</li>`;
                    }
                });
                categoriesHtml += '</ul>';
                let categoriesContent = `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c;">${categoriesHtml}</div>`;
                detailsHtml += createSection('Employee Categories', '👥', categoriesContent);
            }
        } else { // Individual
            params.header_title = '👤 New Individual/Family Health Insurance Quote Request';
            params.header_subtitle = 'A new individual or family has requested a health insurance quote.';
            params.contact_name = data.fullName;
            params.email = data.email;
            const phoneITI = phoneInputInstances['ind-phone'];
            params.phone = phoneITI ? phoneITI.getNumber() : data.phone;
            let setupDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">${createInfoItem('Visa Emirate', data.visaEmirate)}${createInfoItem('Insurance For', data.insuranceFor.replace(/_/g, ' '))}${createInfoItem('Number of Members', data.numMembers)}</div>`;
            detailsHtml += createSection('Quote Setup', '📝', setupDetails);
            let membersHtml = '';
            for (let i = 1; i <= data.numMembers; i++) {
                membersHtml += `<div style="margin-bottom: 16px; padding: 16px; border: 1px solid #e5e7eb; border-radius: 8px;"><p style="font-weight: 600; color: #592260; margin-bottom: 12px;">Member ${i} Details</p><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">${createInfoItem('Date of Birth', data[`member_${i}_dob`])}${createInfoItem('Gender', data[`member_${i}_gender`])}${createInfoItem('Marital Status', data[`member_${i}_marital`])}${data[`member_${i}_relation`] ? createInfoItem('Relationship', data[`member_${i}_relation`]) : ''}</div></div>`;
            }
            detailsHtml += createSection('Member Details', '👨‍👩‍👧‍👦', membersHtml);
            const benefits = ['dental', 'optical'].filter(b => data[b]).join(', ') || 'None';
            let planDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">${createInfoItem('Network Coverage', data.network)}${createInfoItem('Annual Benefit Limit', data.benefitLimit)}${createInfoItem('Optional Benefits', benefits, true)}</div>`;
            detailsHtml += createSection('Plan Preferences', '🛡️', planDetails);
        }
        params.email_body = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${params.formType} Request</title></head><body style="margin:0;padding:0;box-sizing:border-box;font-family:'Inter',sans-serif;line-height:1.6;color:#1f2937;background-color:#f9fafb;"><div style="max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)"><div style="background:linear-gradient(135deg,#592260 0%,#00a89c 100%);color:#fff;padding:32px 24px;text-align:center"><h1 style="font-size:24px;font-weight:700;margin-bottom:8px">${params.header_title}</h1><p style="font-size:16px;opacity:.9">${params.header_subtitle}</p></div><div style="padding:32px 24px"><div style="margin-bottom:32px"><div style="font-size:18px;font-weight:600;color:#592260;margin-bottom:16px;display:flex;align-items:center;gap:8px"><span style="content:'';width:4px;height:20px;background:#00a89c;border-radius:2px"></span>👤 Contact Information</div><div style="background:linear-gradient(135deg,#edf9f8 0%,#d9f2f0 100%);padding:20px;border-radius:8px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div style="padding:12px;background:rgba(255,255,255,.7);border-radius:6px"><div style="font-size:11px;color:#00a89c;text-transform:uppercase;font-weight:500;margin-bottom:4px">Name</div><div style="font-size:14px;color:#1f2937;font-weight:600">${params.contact_name}</div></div><div style="padding:12px;background:rgba(255,255,255,.7);border-radius:6px"><div style="font-size:11px;color:#00a89c;text-transform:uppercase;font-weight:500;margin-bottom:4px">Email</div><div style="font-size:14px;color:#1f2937;font-weight:600">${params.email}</div></div><div style="grid-column:1/-1;padding:12px;background:rgba(255,255,255,.7);border-radius:6px"><div style="font-size:11px;color:#00a89c;text-transform:uppercase;font-weight:500;margin-bottom:4px">Phone</div><div style="font-size:14px;color:#1f2937;font-weight:600">${params.phone}</div></div></div></div></div>${detailsHtml}<div style="background:linear-gradient(135deg,#eef8f7 0%,#d9f2f0 100%);padding:16px;border-radius:8px;border-left:4px solid #00a89c;margin:16px 0"><p style="color:#1f2937;font-weight:500;margin:0"><strong>⚠️ Action Required:</strong> Please contact the customer to provide a personalized quote.</p></div></div><div style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb"><p style="font-size:14px;color:#6b7280;margin-bottom:8px">This request was submitted via the website.</p><p style="font-size:14px;color:#6b7280">Generated by <span style="font-weight:600;color:#592260">Reliable Insurance Services</span></p></div></div></body></html>`;
        return params;
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        if (!validateStep(currentStep)) return;
        if (EMAILJS_SERVICE_ID === 'YOUR_SERVICE_ID' || EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID') {
            showCustomAlert('Configuration Needed', 'The form is not connected to an email service. Please configure EmailJS credentials in the health-form.js file.', () => customAlertModal.classList.add('hidden'));
            return;
        }
        nextBtn.disabled = true;
        nextBtn.innerHTML = `<span class="loader"></span>Submitting...`;
        const templateParams = gatherFormData();
        try {
            await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
            const successHtml = `<div class="text-center py-10 flex flex-col items-center justify-center h-full"><i data-lucide="check-circle" class="h-20 w-20 text-green-500 mx-auto mb-4"></i><h2 class="text-2xl font-bold text-gray-800">Request Submitted!</h2><p class="text-gray-600 mt-2 max-w-md">Thank you for your submission. We will send a personalized quote to your email within 24 hours.</p><a href="index.html" class="btn-primary bg-[#592260] hover:bg-[#4d1b51] text-white font-bold py-3 px-8 rounded-lg inline-block mt-8">Back to Home</a></div>`;
            formContent.innerHTML = successHtml;
            formNavigation.style.display = 'none';
            stepIndicatorsContainer.innerHTML = '';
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

    // --- Start the application ---
    initialize();
});
