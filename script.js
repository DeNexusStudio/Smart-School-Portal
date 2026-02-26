/* ============================================
   NAVIGATION TOGGLE
   ============================================ */

document.addEventListener('DOMContentLoaded', function() {
    const navToggle = document.getElementById('navToggle');
    const navMenu = document.getElementById('navMenu');

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', function() {
            navToggle.classList.toggle('active');
            navMenu.classList.toggle('active');
        });

        // Close menu when a link is clicked
        const navLinks = navMenu.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', function() {
                navToggle.classList.remove('active');
                navMenu.classList.remove('active');
            });
        });
    }

    // Initialize payment page if on payment.html
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        calculateTotal();
    }

    // Initialize success page if on success.html
    if (document.querySelector('.success-container')) {
        displayReceiptData();
    }
});

/* ============================================
   PAYMENT PAGE FUNCTIONS
   ============================================ */

// Format number as Nigerian Naira with commas
function formatNGN(amount) {
    return '₦' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// Calculate and display total amount
function calculateTotal() {
    // Get level value
    const levelSelect = document.getElementById('level');
    const levelAmount = levelSelect.value ? parseInt(levelSelect.value) : 0;

    // Get bus option value
    const busRadios = document.getElementsByName('busOption');
    let busAmount = 0;
    for (let radio of busRadios) {
        if (radio.checked) {
            busAmount = parseInt(radio.value) || 0;
            break;
        }
    }

    // Calculate total fee
    const totalFee = levelAmount + busAmount;

    // Get payment option
    const paymentRadios = document.getElementsByName('paymentOption');
    let paymentType = 'full';
    for (let radio of paymentRadios) {
        if (radio.checked) {
            paymentType = radio.value;
            break;
        }
    }

    // Calculate amount to pay and remaining balance
    let amountToPay = totalFee;
    let remainingBalance = 0;

    if (paymentType === 'part') {
        amountToPay = Math.ceil(totalFee / 2);
        remainingBalance = totalFee - amountToPay;
    }

    // Update display
    document.getElementById('totalFee').textContent = formatNGN(totalFee);
    document.getElementById('amountToPay').textContent = formatNGN(amountToPay);

    // Show/hide balance item
    const balanceItem = document.getElementById('balanceItem');
    if (remainingBalance > 0) {
        balanceItem.style.display = 'block';
        document.getElementById('remainingBalance').textContent = formatNGN(remainingBalance);
    } else {
        balanceItem.style.display = 'none';
    }

    // Store values for later use
    window.paymentData = {
        totalFee: totalFee,
        amountToPay: amountToPay,
        remainingBalance: remainingBalance,
        paymentType: paymentType
    };
}

// Validate form fields
function validateForm() {
    let isValid = true;
    const errors = {};

    // Clear previous errors
    document.querySelectorAll('.error-message').forEach(el => el.textContent = '');

    // Validate student name
    const studentName = document.getElementById('studentName').value.trim();
    if (!studentName) {
        errors.studentName = 'Student name is required';
        isValid = false;
    }

    // Validate parent email
    const parentEmail = document.getElementById('parentEmail').value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!parentEmail) {
        errors.parentEmail = 'Email is required';
        isValid = false;
    } else if (!emailRegex.test(parentEmail)) {
        errors.parentEmail = 'Please enter a valid email address';
        isValid = false;
    }

    // Validate parent phone
    const parentPhone = document.getElementById('parentPhone').value.trim();
    if (!parentPhone) {
        errors.parentPhone = 'Phone number is required';
        isValid = false;
    }

    // Validate level
    const level = document.getElementById('level').value;
    if (!level) {
        errors.level = 'Please select a level';
        isValid = false;
    }

    // Display errors
    Object.keys(errors).forEach(key => {
        const errorEl = document.getElementById(key + 'Error');
        if (errorEl) {
            errorEl.textContent = errors[key];
        }
    });

    return isValid;
}

// Initiate payment with Flutterwave
function initiatePayment() {
    if (!validateForm()) {
        return;
    }

    const studentName = document.getElementById('studentName').value.trim();
    const parentEmail = document.getElementById('parentEmail').value.trim();
    const parentPhone = document.getElementById('parentPhone').value.trim();
    const levelSelect = document.getElementById('level');
    const levelText = levelSelect.options[levelSelect.selectedIndex].text;

    // Store data in localStorage for success page
    const paymentData = window.paymentData;
    sessionStorage.setItem('paymentData', JSON.stringify({
        studentName: studentName,
        parentEmail: parentEmail,
        parentPhone: parentPhone,
        class: levelText.split(' - ')[0],
        totalFee: paymentData.totalFee,
        amountToPay: paymentData.amountToPay,
        remainingBalance: paymentData.remainingBalance,
        paymentType: paymentData.paymentType
    }));

    // Flutterwave Inline Popup
    // IMPORTANT: Replace 'YOUR_PUBLIC_KEY' with your actual Flutterwave public key
    FlutterwaveCheckout({
        public_key: "FLWPUBK-aad4caa901610c1cc392096880efa028-X",
        tx_ref: "Smart-School-" + Date.now(),
        amount: paymentData.amountToPay,
        currency: "NGN",
        payment_options: "card,banktransfer",
        customer: {
            email: parentEmail,
            phone_number: parentPhone,
            name: studentName
        },
        customizations: {
            title: "Smart School Fees",
            description: "Pay your school fees securely",
            logo: "https://checkout.flutterwave.com/assets/img/hero.png"
        },
        callback: function(data) {
            // Handle payment response
            if (data.status === "completed") {
                // Successful payment
                const transactionRef = data.transaction_id || data.tx_ref || "REF-" + Date.now();
                sessionStorage.setItem('transactionRef', transactionRef);
                window.location.href = 'success.html';
            } else if (data.status === "cancelled") {
                alert('Payment cancelled by user');
            } else {
                alert('Payment failed. Please try again.');
            }
        },
        onclose: function() {
            // User closed the modal
            console.log('Payment modal closed');
        }
    });
}

/* ============================================
   SUCCESS PAGE FUNCTIONS
   ============================================ */

// Display receipt data on success page
function displayReceiptData() {
    const paymentData = sessionStorage.getItem('paymentData');
    const transactionRef = sessionStorage.getItem('transactionRef');

    if (paymentData) {
        const data = JSON.parse(paymentData);

        // Populate receipt fields
        document.getElementById('receiptStudentName').textContent = data.studentName || '-';
        document.getElementById('receiptClass').textContent = data.class || '-';
        document.getElementById('receiptAmountPaid').textContent = formatNGN(data.amountToPay);
        document.getElementById('receiptReference').textContent = transactionRef || 'REF-' + Date.now();

        // Show balance if applicable
        if (data.remainingBalance > 0) {
            document.getElementById('balanceReceiptItem').style.display = 'block';
            document.getElementById('receiptBalance').textContent = formatNGN(data.remainingBalance);
        }

        // Set current date
        const today = new Date();
        const dateString = today.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('receiptDate').textContent = dateString;
    }
}

// Download receipt as PDF
function downloadReceipt() {
    const element = document.querySelector('.receipt-section');
    const studentName = document.getElementById('receiptStudentName').textContent;

    // Using html2pdf.js library
    const opt = {
        margin: 10,
        filename: `Receipt-${studentName}-${Date.now()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
    };

    // Construct PDF HTML content
    const receiptHTML = `
        <div style="text-align: center; font-family: Arial, sans-serif;">
            <h2>Smart School - Payment Receipt</h2>
            <hr style="margin: 20px 0;">
            <div style="text-align: left; margin: 20px auto; max-width: 400px;">
                <p><strong>School Name:</strong> Smart School</p>
                <p><strong>Student Name:</strong> ${document.getElementById('receiptStudentName').textContent}</p>
                <p><strong>Class:</strong> ${document.getElementById('receiptClass').textContent}</p>
                <p><strong>Amount Paid:</strong> ${document.getElementById('receiptAmountPaid').textContent}</p>
                ${document.getElementById('balanceReceiptItem').style.display !== 'none' ? `<p><strong>Remaining Balance:</strong> ${document.getElementById('receiptBalance').textContent}</p>` : ''}
                <p><strong>Transaction Reference:</strong> ${document.getElementById('receiptReference').textContent}</p>
                <p><strong>Payment Date:</strong> ${document.getElementById('receiptDate').textContent}</p>
            </div>
            <hr style="margin: 20px 0;">
            <p style="font-size: 12px; color: #666;">Secure Payment Portal – Powered by DeNexusDewPoint Limited</p>
        </div>
    `;

    html2pdf().set(opt).fromString(receiptHTML).save();
}

// Print receipt
function printReceipt() {
    window.print();
}

// Go back to payment portal
function backToPortal() {
    // Clear session storage
    sessionStorage.clear();
    // Redirect to home
    window.location.href = 'index.html';
}

/* ============================================
   UTILITY FUNCTIONS
   ============================================ */

// Copy to clipboard (useful for transaction reference)
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(function() {
        alert('Copied to clipboard: ' + text);
    }, function(err) {
        console.error('Could not copy text: ', err);
    });
}

// Prevent form submission on Enter key for better UX
document.addEventListener('keypress', function(e) {
    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm && e.key === 'Enter' && e.target.type !== 'textarea') {
        e.preventDefault();
    }
});
