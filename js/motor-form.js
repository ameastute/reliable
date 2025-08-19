document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('motorInsuranceForm');
    if (!form) return;

    lucide.createIcons();

    // --- CONFIGURATION ---
    const EMAILJS_SERVICE_ID = 'service_50io2b3';
    const EMAILJS_TEMPLATE_ID = 'template_v2uqhvs';
    const EMAILJS_PUBLIC_KEY = '1YnpzK8OoizD8E0Vy';

    // --- DOM ELEMENTS ---
    const formContent = document.getElementById('form-content');
    const formNavigation = document.getElementById('form-navigation');
    const stepIndicatorsContainer = document.getElementById('step-indicators');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const carMakeModal = document.getElementById('carMakeModal');
    const closeCarMakeModalBtn = document.getElementById('closeCarMakeModalBtn');
    const carMakeGrid = document.getElementById('carMakeGrid');
    const customAlertModal = document.getElementById('customAlertModal');
    const customAlertTitle = document.getElementById('customAlertTitle');
    const customAlertMessage = document.getElementById('customAlertMessage');
    const customAlertConfirmBtn = document.getElementById('customAlertConfirmBtn');

    // --- STATE ---
    let currentStep = 0;
    let formSteps = [];
    let stepIndicators = [];
    let carData = {};
    let phoneInputInstance = null;

    const formFlowSteps = [
        { id: 'vehicle', title: 'Vehicle Details', desc: 'Tell us about your car' },
        { id: 'driver', title: 'Driver Details', desc: 'A bit about you' },
        { id: 'history', title: 'Insurance History', desc: 'Your past coverage' },
        { id: 'final', title: 'Final Details', desc: 'Get your quotes' }
    ];

    // --- INITIALIZATION ---
    async function initialize() {
        if (EMAILJS_PUBLIC_KEY !== 'YOUR_PUBLIC_KEY') {
            emailjs.init(EMAILJS_PUBLIC_KEY);
        }
        
        buildForm();
        
        try {
            // Assuming car-data.json is in a 'js' folder relative to the HTML
            const response = await fetch('js/car-data.json');
            if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
            carData = await response.json();
            populateMakes();
        } catch (error) {
            console.error('Failed to load car data:', error);
            showCustomAlert("Error Loading Data", "We couldn't load car data. Manual entry is enabled.", () => {
                customAlertModal.classList.add('hidden');
            });
        }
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
        
        populateStaticDropdowns();
        setupEventListeners();
        showStep(currentStep);
    }

    // --- EVENT LISTENERS ---
    function setupEventListeners() {
        nextBtn.addEventListener('click', handleNextClick);
        prevBtn.addEventListener('click', () => { if (currentStep > 0) { currentStep--; showStep(currentStep); } });
        form.addEventListener('submit', handleFormSubmit);

        // Event delegation for dynamically added elements if necessary
        form.addEventListener('change', e => {
            if (e.target.id === 'carYear' || e.target.id === 'carMake') updateModelDropdown();
            if (e.target.id === 'carModel') updateVariantDropdown();
            if (e.target.id === 'carNotListedCheckbox') handleCarNotListed(e);
            if (e.target.id === 'isInsured') handleIsInsuredChange(e);
            if (e.target.id === 'isComprehensive') {
                document.getElementById('hasAgencyRepairContainer').classList.toggle('hidden', e.target.value !== 'Yes');
            }
        });

        form.addEventListener('click', e => {
            if (e.target.id === 'carMake') carMakeModal.classList.remove('hidden');
            if (e.target.id === 'uploadBtn') document.getElementById('chassisNumberDiv').classList.remove('hidden');
            if (e.target.id === 'skipBtn') {
                document.getElementById('chassisNumberDiv').classList.add('hidden');
                document.getElementById('chassisNumber').value = '';
            }
        });
        
        closeCarMakeModalBtn.addEventListener('click', () => carMakeModal.classList.add('hidden'));
    }

    // --- STEP & NAVIGATION LOGIC ---
    function handleNextClick() {
        if (!validateStep(currentStep)) return;
        
        if (currentStep === 2 && document.getElementById('noClaims').value !== 'No') {
            showCustomAlert("Important Information", "You must provide a No Claims Certificate from your insurer before we can issue your policy.", () => {
                customAlertModal.classList.add('hidden');
                if (currentStep < formSteps.length - 1) {
                    currentStep++;
                    showStep(currentStep);
                }
            });
            return;
        }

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
        if (formFlowSteps[stepIndex].id === 'final' && !phoneInputInstance) {
            const phoneInput = document.getElementById('mobile');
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
            nextBtn.innerHTML = `Get Quotes <i data-lucide="send" class="h-4 w-4 ml-2"></i>`;
        } else {
            nextBtn.innerHTML = `Next <i data-lucide="arrow-right" class="h-4 w-4 ml-2"></i>`;
        }
        lucide.createIcons({ nodes: [nextBtn] });
    }

    // --- DYNAMIC CONTENT & FORM LOGIC ---
    function getStepContent(id) {
        const formField = (label, name, input, required = true) => `<div class="form-field"><label for="${name}" class="form-field-label">${label}${required ? '*' : ''}</label>${input}<div id="error-${name}" class="error-message"></div></div>`;
        switch (id) {
            case 'vehicle': return `<h3 class="form-step-title">Vehicle Details</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('City of Registration', 'registrationCity', '<select id="registrationCity" name="registrationCity" class="form-select" required><option value="">Select an Emirate</option><option>Abu Dhabi</option><option>Ajman</option><option>Dubai</option><option>Fujairah</option><option>Ras Al Khaimah</option><option>Sharjah</option><option>Umm Al Quwain</option></select>')}<div class="sm:col-span-2"></div>${formField('Car Year', 'carYear', '<select id="carYear" name="carYear" class="form-select" required><option value="">Select Year</option></select>')}${formField('Car Make', 'carMake', '<input type="text" id="carMake" name="carMake" class="form-input" placeholder="Click to Select Make" readonly required>')}${formField('Car Model', 'carModel', '<select id="carModel" name="carModel" class="form-select" required disabled><option value="">Select Year & Make</option></select>')}<div id="variantContainer" class="hidden">${formField('Car Variant', 'carVariant', '<select id="carVariant" name="carVariant" class="form-select" disabled><option value="">Select Model First</option></select>')}</div><div class="sm:col-span-2">${formField('Is your car GCC-spec?', 'isGccSpec', '<select name="isGccSpec" class="form-select" required><option value="">Select an option</option><option value="Yes">Yes</option><option value="No">No</option></select>')}</div><div class="flex items-center sm:col-span-2 mt-2"><input type="checkbox" id="carNotListedCheckbox" class="h-4 w-4 rounded"><label for="carNotListedCheckbox" class="ml-2 text-sm">My car is not listed</label></div><div id="manualCarFields" class="hidden sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('Car Make', 'manualCarMake', '<input type="text" name="manualCarMake" class="form-input" placeholder="e.g., Toyota">')}${formField('Car Model', 'manualCarModel', '<input type="text" name="manualCarModel" class="form-input" placeholder="e.g., Camry">')}${formField('Car Year', 'manualCarYear', '<input type="number" name="manualCarYear" class="form-input" placeholder="e.g., 2023">')}${formField('Car Variant', 'manualCarVariant', '<input type="text" name="manualCarVariant" class="form-input" placeholder="e.g., SE">', false)}</div></div>`;
            case 'driver': return `<h3 class="form-step-title">Driver & Usage Details</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('Date of Birth', 'dob', '<input type="date" id="dob" name="dob" class="form-input" required>')}${formField('Nationality', 'nationality', '<input type="text" id="nationality" name="nationality" class="form-input" placeholder="e.g., Indian" required>')}${formField('UAE Driving Experience', 'drivingExperience', '<select id="drivingExperience" name="drivingExperience" class="form-select" required><option value="">Select Experience</option><option>0-1 Year</option><option>1-2 Years</option><option>2+ Years</option></select>')}${formField('First Year of Car\'s Registration', 'firstRegistrationDate', '<input type="date" id="firstRegistrationDate" name="firstRegistrationDate" class="form-input" required>')}</div>`;
            case 'history': return `<h3 class="form-step-title">Insurance History</h3><div class="grid grid-cols-1 sm:grid-cols-2 gap-x-6">${formField('Is car currently insured?', 'isInsured', '<select name="isInsured" id="isInsured" class="form-select" required><option value="">Select an option</option><option>Yes</option><option>No</option></select>')}${formField('No Claims Certificate?', 'noClaims', '<select name="noClaims" id="noClaims" class="form-select" required><option value="">Select an option</option><option>No</option><option>1 Year</option><option>2 Years</option><option>3 Years</option></select>')}</div><div id="isInsuredYesFields" class="hidden sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 mt-4">${formField('Is policy comprehensive?', 'isComprehensive', '<select name="isComprehensive" id="isComprehensive" class="form-select"><option value="">Select an option</option><option>Yes</option><option>No</option></select>')}<div id="hasAgencyRepairContainer" class="hidden">${formField('Does it include Agency Repair?', 'hasAgencyRepair', '<select name="hasAgencyRepair" id="hasAgencyRepair" class="form-select"><option value="">Select an option</option><option>Yes</option><option>No</option></select>')}</div></div><div id="isInsuredNoFields" class="hidden sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 mt-4">${formField('When did policy expire?', 'policyExpiryDate', '<input type="date" id="policyExpiryDate" name="policyExpiryDate" class="form-input">')}${formField('Have Test Passing Certificate?', 'hasTestCertificate', '<select name="hasTestCertificate" class="form-select"><option value="">Select an option</option><option>Yes</option><option>No</option></select>')}</div>`;
            case 'final': return `<h3 class="form-step-title">Final Details</h3><div class="text-center bg-primary-light p-4 rounded-lg mb-6"><p class="text-sm text-primary font-medium">For the most accurate quote, provide your Mulkiya or Chassis number.</p><div class="flex justify-center space-x-4 mt-3"><button type="button" id="uploadBtn" class="btn-primary bg-[#592260] text-white text-sm font-bold py-2 px-5 rounded-lg">Provide Details</button><button type="button" id="skipBtn" class="btn-secondary bg-gray-500 text-white text-sm font-bold py-2 px-5 rounded-lg">Skip for Now</button></div><div id="chassisNumberDiv" class="hidden mt-4">${formField('Vehicle Chassis Number', 'chassisNumber', '<input type="text" id="chassisNumber" name="chassisNumber" class="form-input text-center" placeholder="Enter Chassis Number (from Mulkiya)">', false)}</div></div><div class="grid grid-cols-1">${formField('Full Name', 'fullName', '<input type="text" name="fullName" class="form-input" placeholder="Enter your full name" required>')}${formField('Email Address', 'email', '<input type="email" name="email" class="form-input" placeholder="Enter your email" required>')}${formField('Mobile Number', 'mobile', '<input type="tel" id="mobile" name="mobile" class="form-input" placeholder="Enter your mobile number" required>')}</div>`;
            default: return '';
        }
    }
    
    function populateStaticDropdowns() {
        const carYearSelect = document.getElementById('carYear');
        if (!carYearSelect) return;
        const currentYear = new Date().getFullYear();
        for (let y = currentYear; y >= 2000; y--) carYearSelect.innerHTML += `<option value="${y}">${y}</option>`;
    }

    function populateMakes() {
        if (!carData.makes || !carMakeGrid) return;
        carMakeGrid.innerHTML = '';
        carData.makes.forEach(make => {
            const item = document.createElement('div');
            item.className = 'car-make-item';
            item.innerHTML = `<img src="${make.logo}" alt="${make.name} Logo" onerror="this.style.display='none'"><span class="mt-auto">${make.name}</span>`;
            item.addEventListener('click', () => {
                const carMakeInput = document.getElementById('carMake');
                carMakeInput.value = make.name;
                carMakeInput.dispatchEvent(new Event('change', { bubbles: true }));
                carMakeModal.classList.add('hidden');
            });
            carMakeGrid.appendChild(item);
        });
    }

    function updateModelDropdown() {
        const year = document.getElementById('carYear').value;
        const make = document.getElementById('carMake').value;
        const modelSelect = document.getElementById('carModel');
        modelSelect.innerHTML = '<option value="">Select Model</option>';
        modelSelect.disabled = true;
        if (year && make && carData.models[make]?.[year]) {
            carData.models[make][year].forEach(model => {
                modelSelect.innerHTML += `<option value="${model.name}">${model.name}</option>`;
            });
            modelSelect.disabled = false;
        } else if (year && make) {
            modelSelect.innerHTML = '<option value="">No models for this year</option>';
        }
        updateVariantDropdown();
    }

    function updateVariantDropdown() {
        const year = document.getElementById('carYear').value;
        const make = document.getElementById('carMake').value;
        const modelName = document.getElementById('carModel').value;
        const variantSelect = document.getElementById('carVariant');
        const variantContainer = document.getElementById('variantContainer');
        variantContainer.classList.add('hidden');
        variantSelect.innerHTML = '<option value="">Select Variant</option>';
        variantSelect.disabled = true;
        variantSelect.required = false;
        if (year && make && modelName && carData.models[make]?.[year]) {
            const modelData = carData.models[make][year].find(m => m.name === modelName);
            if (modelData && modelData.variants && modelData.variants.length > 0) {
                modelData.variants.forEach(variant => {
                    variantSelect.innerHTML += `<option value="${variant}">${variant}</option>`;
                });
                variantContainer.classList.remove('hidden');
                variantSelect.disabled = false;
                variantSelect.required = true;
            }
        }
    }

    function handleCarNotListed(e) {
        const isChecked = e.target.checked;
        const autoFields = ['registrationCity', 'carYear', 'carMake', 'carModel', 'carVariant', 'isGccSpec'];
        const manualFieldsContainer = document.getElementById('manualCarFields');
        const manualInputs = manualFieldsContainer.querySelectorAll('input');
        
        manualFieldsContainer.classList.toggle('hidden', !isChecked);
        
        autoFields.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.disabled = isChecked;
                el.required = !isChecked;
                if (isChecked) el.classList.remove('invalid');
            }
        });
        
        manualInputs.forEach(input => {
            input.disabled = !isChecked;
            const isVariant = input.name === 'manualCarVariant';
            input.required = isChecked && !isVariant;
            if (!isChecked) input.classList.remove('invalid');
        });
    }

    function handleIsInsuredChange(e) {
        const value = e.target.value;
        document.getElementById('isInsuredYesFields').classList.toggle('hidden', value !== 'Yes');
        document.getElementById('isInsuredNoFields').classList.toggle('hidden', value !== 'No');
        document.getElementById('isComprehensive').required = (value === 'Yes');
        document.getElementById('policyExpiryDate').required = (value === 'No');
        document.getElementById('hasTestCertificate').required = (value === 'No');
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

        const inputs = currentStepEl.querySelectorAll('input[required], select[required], textarea[required]');
        inputs.forEach(input => {
            if (input.closest('.hidden') || input.disabled) return;
            
            const name = input.name;
            const errorEl = document.getElementById(`error-${name}`);
            let message = '';

            if (!input.value.trim()) {
                message = 'This field is required.';
            } else if (input.type === 'email' && !/^\S+@\S+\.\S+$/.test(input.value)) {
                message = 'Please enter a valid email address.';
            } else if (input.id === 'mobile') {
                if (phoneInputInstance && !phoneInputInstance.isValidNumber()) {
                    message = 'Please enter a valid phone number.';
                }
            } else if (input.type === 'date') {
                if (new Date(input.value) > new Date()) {
                    message = 'Date cannot be in the future.';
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
        const isManual = document.getElementById('carNotListedCheckbox').checked;

        const params = {
            reply_to: data.email,
            fullName: data.fullName,
            email: data.email,
            mobile: phoneInputInstance ? phoneInputInstance.getNumber() : data.mobile,
            registrationCity: data.registrationCity,
            carYear: isManual ? data.manualCarYear : data.carYear,
            carMake: isManual ? data.manualCarMake : data.carMake,
            carModel: isManual ? data.manualCarModel : data.carModel,
            carVariant: isManual ? data.manualCarVariant : data.carVariant,
            isGccSpec: data.isGccSpec,
            dob: data.dob,
            nationality: data.nationality,
            drivingExperience: data.drivingExperience,
            firstRegistrationDate: data.firstRegistrationDate,
            isInsured: data.isInsured,
            noClaims: data.noClaims,
            isComprehensive: data.isComprehensive || 'N/A',
            hasAgencyRepair: data.hasAgencyRepair || 'N/A',
            policyExpiryDate: data.policyExpiryDate || 'N/A',
            hasTestCertificate: data.hasTestCertificate || 'N/A',
            chassisNumber: data.chassisNumber || 'Not Provided',
        };

        const createInfoItem = (label, value) => {
            if (!value) return '';
            return `<div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; border-left: 3px solid #00a89c;"><div style="font-size: 12px; font-weight: 500; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px;">${label}</div><div style="font-size: 14px; font-weight: 600; color: #1f2937;">${value}</div></div>`;
        };
        
        const createSection = (title, icon, content) => `<div style="margin-bottom: 32px;"><div style="font-size: 18px; font-weight: 600; color: #592260; margin-bottom: 16px; display: flex; align-items: center; gap: 8px;"><span style="width: 4px; height: 20px; background: #00a89c; border-radius: 2px;"></span>${icon} ${title}</div>${content}</div>`;

        let vehicleDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Registration City', params.registrationCity)}
            ${createInfoItem('Car Year', params.carYear)}
            ${createInfoItem('Car Make', params.carMake)}
            ${createInfoItem('Car Model', params.carModel)}
            ${params.carVariant ? createInfoItem('Car Variant', params.carVariant) : ''}
            ${createInfoItem('GCC Spec?', params.isGccSpec)}
            ${createInfoItem('Chassis Number', params.chassisNumber)}
        </div>`;

        let driverDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Date of Birth', params.dob)}
            ${createInfoItem('Nationality', params.nationality)}
            ${createInfoItem('UAE Driving Experience', params.drivingExperience)}
            ${createInfoItem('First Registration Date', params.firstRegistrationDate)}
        </div>`;
        
        let historyDetails = `<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            ${createInfoItem('Currently Insured?', params.isInsured)}
            ${createInfoItem('No Claims Certificate', params.noClaims)}
            ${params.isInsured === 'Yes' ? createInfoItem('Policy is Comprehensive?', params.isComprehensive) : ''}
            ${params.isInsured === 'Yes' && params.isComprehensive === 'Yes' ? createInfoItem('Includes Agency Repair?', params.hasAgencyRepair) : ''}
            ${params.isInsured === 'No' ? createInfoItem('Policy Expiry Date', params.policyExpiryDate) : ''}
            ${params.isInsured === 'No' ? createInfoItem('Has Test Certificate?', params.hasTestCertificate) : ''}
        </div>`;

        params.email_body = `<!DOCTYPE html>...`; // Full HTML email body
        params.email_body = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>Motor Insurance Request</title></head><body style="margin:0;padding:0;box-sizing:border-box;font-family:'Inter',sans-serif;line-height:1.6;color:#1f2937;background-color:#f9fafb;"><div style="max-width:600px;margin:20px auto;background-color:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 6px -1px rgba(0,0,0,.1)"><div style="background:linear-gradient(135deg,#592260 0%,#00a89c 100%);color:#fff;padding:32px 24px;text-align:center"><h1 style="font-size:24px;font-weight:700;margin-bottom:8px">🚗 New Motor Insurance Quote Request</h1><p style="font-size:16px;opacity:.9">A new customer has requested a motor insurance quote.</p></div><div style="padding:32px 24px">${createSection('Contact Information','📞',`<div style="background:linear-gradient(135deg,#edf9f8 0%,#d9f2f0 100%);padding:20px;border-radius:8px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">${createInfoItem('Full Name',params.fullName)}${createInfoItem('Email',params.email)}<div style="grid-column:1/-1">${createInfoItem('Mobile',params.mobile)}</div></div></div>`)}${createSection('Vehicle Details', '🚗', vehicleDetails)}${createSection('Driver Details', '👤', driverDetails)}${createSection('Insurance History', '📜', historyDetails)}<div style="background:linear-gradient(135deg,#eef8f7 0%,#d9f2f0 100%);padding:16px;border-radius:8px;border-left:4px solid #00a89c;margin:16px 0"><p style="color:#1f2937;font-weight:500;margin:0"><strong>⚠️ Action Required:</strong> Please contact the customer to provide personalized quotes.</p></div></div><div style="background-color:#f9fafb;padding:24px;text-align:center;border-top:1px solid #e5e7eb"><p style="font-size:14px;color:#6b7280;margin-bottom:8px">This request was submitted via the website.</p><p style="font-size:14px;color:#6b7280">Generated by <span style="font-weight:600;color:#592260">Reliable Insurance Services</span></p></div></div></body></html>`;

        return params;
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        if (!validateStep(currentStep)) return;

        if (EMAILJS_SERVICE_ID === 'YOUR_SERVICE_ID' || EMAILJS_TEMPLATE_ID === 'YOUR_TEMPLATE_ID') {
            showCustomAlert('Configuration Needed', 'Please configure EmailJS credentials in the motor-form.js file.', () => customAlertModal.classList.add('hidden'));
            return;
        }

        nextBtn.disabled = true;
        nextBtn.innerHTML = `<span class="loader"></span>Submitting...`;

        const templateParams = gatherFormData();

        try {
            await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
            const successHtml = `<div class="text-center py-10 flex flex-col items-center justify-center h-full"><i data-lucide="check-circle" class="h-20 w-20 text-green-500 mx-auto mb-4"></i><h2 class="text-2xl font-bold text-gray-800">Request Submitted!</h2><p class="text-gray-600 mt-2 max-w-md">Thank you for your inquiry. Our team will contact you shortly with your personalized quotes.</p><a href="index.html" class="btn-primary bg-[#592260] hover:bg-[#4d1b51] text-white font-bold py-3 px-8 rounded-lg inline-block mt-8">Back to Home</a></div>`;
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
