// Invoice counter - starts at 60 and increments with each new invoice
let invoiceCounter = 60;


// French number to words conversion
function numberToFrenchWords(num) {
    if (num === 0) return 'zéro';

    const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
    const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

    function convertLessThanThousand(n) {
        if (n === 0) return '';
        if (n < 10) return units[n];
        if (n < 20) return teens[n - 10];
        if (n < 100) {
            const ten = Math.floor(n / 10);
            const unit = n % 10;
            if (ten === 7 || ten === 9) {
                const base = tens[ten];
                const remainder = n % 20;
                if (remainder < 10) {
                    return base + '-' + units[remainder];
                } else {
                    return base + '-' + teens[remainder - 10];
                }
            }
            if (unit === 1 && ten !== 8) {
                return tens[ten] + ' et un';
            }
            if (unit === 0) {
                return ten === 8 ? tens[ten] + 's' : tens[ten];
            }
            return tens[ten] + '-' + units[unit];
        }

        const hundred = Math.floor(n / 100);
        const remainder = n % 100;
        let result = '';

        if (hundred === 1) {
            result = 'cent';
        } else {
            result = units[hundred] + ' cent';
        }

        if (remainder === 0 && hundred > 1) {
            result += 's';
        }

        if (remainder > 0) {
            result += ' ' + convertLessThanThousand(remainder);
        }

        return result;
    }

    // Round to nearest integer
    num = Math.round(num);

    if (num >= 1000000) {
        const millions = Math.floor(num / 1000000);
        const remainder = num % 1000000;
        let result = millions === 1 ? 'un million' : convertLessThanThousand(millions) + ' millions';
        if (remainder > 0) {
            result += ' ' + numberToFrenchWords(remainder);
        }
        return result;
    }

    if (num >= 1000) {
        const thousands = Math.floor(num / 1000);
        const remainder = num % 1000;
        let result = thousands === 1 ? 'mille' : convertLessThanThousand(thousands) + ' mille';
        if (remainder > 0) {
            result += ' ' + convertLessThanThousand(remainder);
        }
        return result;
    }

    return convertLessThanThousand(num);
}


// Initialize the application
function initializeApp() {
    // Set today's date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('invoiceDate').value = today;

    // Add first product row
    addProductRow();

    // Update invoice number
    updateInvoiceNumber();

    // Set up print hooks
    setupPrintHooks();
}


// Setup print hooks for reliable template population
function setupPrintHooks() {
    // Hook for beforeprint event
    window.addEventListener('beforeprint', () => {
        try {
            populateTemplate();
        } catch (e) {
            console.error('Error populating template:', e);
        }
    });

    // Safari/WebKit fallback
    const mql = window.matchMedia && window.matchMedia('print');
    if (mql && typeof mql.addListener === 'function') {
        mql.addListener(q => {
            if (q.matches) {
                try {
                    populateTemplate();
                } catch (e) {
                    console.error('Error populating template:', e);
                }
            }
        });
    }
}


// Update invoice number display
function updateInvoiceNumber() {
    const invoiceNumberStr = String(invoiceCounter).padStart(4, '0');
    document.getElementById('formInvoiceNumber').textContent = invoiceNumberStr;
    document.getElementById('templateInvoiceNumber').textContent = invoiceNumberStr;
}


// Add a new product row
function addProductRow() {
    const tbody = document.getElementById('productRows');
    const rowCount = tbody.children.length;

    const row = document.createElement('tr');
    row.innerHTML = `
        <td><input type="text" class="product-ref" placeholder="Ref" /></td>
        <td><input type="text" class="product-designation" placeholder="Designation" /></td>
        <td><input type="number" class="product-qte" placeholder="0" step="1" min="0" value="0" oninput="calculateRow(this)" /></td>
        <td><input type="number" class="product-puht" placeholder="0.000" step="0.001" min="0" value="0" oninput="calculateRow(this)" /></td>
        <td><input type="number" class="product-remise" placeholder="0" step="0.01" min="0" max="100" value="0" oninput="calculateRow(this)" /></td>
        <td><input type="number" class="product-tva" placeholder="0" step="0.01" min="0" value="0" oninput="calculateRow(this)" /></td>
        <td class="amount-cell"><span class="product-montant">0.000</span></td>
        <td class="no-print">
            ${rowCount > 0 ? '<button class="btn btn-remove" onclick="removeProductRow(this)">❌</button>' : ''}
        </td>
    `;

    tbody.appendChild(row);
}


// Remove a product row
function removeProductRow(button) {
    const row = button.closest('tr');
    row.remove();
    calculateTotals();
}


// Calculate amount for a single row
function calculateRow(input) {
    const row = input.closest('tr');
    const qte = parseFloat(row.querySelector('.product-qte').value) || 0;
    const puht = parseFloat(row.querySelector('.product-puht').value) || 0;
    const remise = parseFloat(row.querySelector('.product-remise').value) || 0;
    const tva = parseFloat(row.querySelector('.product-tva').value) || 0;

    // Calculate: Montant = Qte × P.U HT × (1 - Remise/100) × (1 + TVA/100)
    const montantHT = qte * puht * (1 - remise / 100);
    const montant = montantHT * (1 + tva / 100);

    row.querySelector('.product-montant').textContent = montant.toFixed(3);

    calculateTotals();
}


// Calculate all totals with Remise Facture support
function calculateTotals() {
    const rows = document.querySelectorAll('#productRows tr');
    let totalHT = 0;
    const tvaGroups = {}; // Group by TVA rate

    rows.forEach(row => {
        const qte = parseFloat(row.querySelector('.product-qte').value) || 0;
        const puht = parseFloat(row.querySelector('.product-puht').value) || 0;
        const remise = parseFloat(row.querySelector('.product-remise').value) || 0;
        const tva = parseFloat(row.querySelector('.product-tva').value) || 0;

        // Calculate HT amount (before TVA)
        const montantHT = qte * puht * (1 - remise / 100);
        totalHT += montantHT;

        // Calculate TVA amount
        const montantTVA = montantHT * (tva / 100);

        // Group by TVA rate
        if (montantHT > 0) {
            if (!tvaGroups[tva]) {
                tvaGroups[tva] = {
                    base: 0,
                    rate: tva,
                    amount: 0
                };
            }
            tvaGroups[tva].base += montantHT;
            tvaGroups[tva].amount += montantTVA;
        }
    });

    // Get Remise Facture value (global discount percentage)
    const remiseFactureInput = document.getElementById('templateRemiseFacture');
    console.log('Remise Facture Input:', remiseFactureInput);
    const remiseFacture = parseFloat(remiseFactureInput ? remiseFactureInput.value : 0) || 0;

    // Calculate totals
    let totalTVA = 0;
    Object.values(tvaGroups).forEach(group => {
        totalTVA += group.amount;
    });

    const timbreFiscal = 1.000;

    // Apply Remise Facture to the subtotal (before Timbre Fiscal)
    const subtotalBeforeRemise = totalHT + totalTVA;
    const remiseFactureAmount = subtotalBeforeRemise * (remiseFacture / 100);
    const subtotalAfterRemise = subtotalBeforeRemise - remiseFactureAmount;
    const netAPayer = subtotalAfterRemise + timbreFiscal;

    // Update FORM display
    document.getElementById('formTotalHT').textContent = totalHT.toFixed(3);
    document.getElementById('formTotalTVA').textContent = totalTVA.toFixed(3);
    document.getElementById('formNetAPayer').textContent = netAPayer.toFixed(3);

    // Store data for template (will be populated when printing)
    window.invoiceData = {
        totalHT,
        totalTVA,
        timbreFiscal,
        remiseFacture,
        remiseFactureAmount,
        netAPayer,
        tvaGroups
    };
}


// Populate template from form data
function populateTemplate() {
    // Populate invoice number
    const invoiceNumberStr = String(invoiceCounter).padStart(4, '0');
    document.getElementById('templateInvoiceNumber').textContent = invoiceNumberStr;

    // Populate customer info
    document.getElementById('templateClientName').textContent = document.getElementById('clientName').value || 'point optic';
    document.getElementById('templateClientAddress').textContent = document.getElementById('clientAddress').value || 'le kram';
    document.getElementById('templateMatFiscal').textContent = document.getElementById('matFiscal').value || '758320/X/C/B/000';

    // Populate payment info
    document.getElementById('templatePayment').textContent = document.getElementById('paymentMethod').value || 'ESP';

    // Format date (DD/MM/YYYY)
    const dateValue = document.getElementById('invoiceDate').value;
    if (dateValue) {
        const [year, month, day] = dateValue.split('-');
        document.getElementById('templateDate').textContent = `${day}/${month}/${year}`;
    }

    // Populate products table
    const formRows = document.querySelectorAll('#productRows tr');
    const templateTableBody = document.getElementById('templateProductRows');
    templateTableBody.innerHTML = '';

    formRows.forEach(formRow => {
        const ref = formRow.querySelector('.product-ref').value;
        const designation = formRow.querySelector('.product-designation').value;
        const qte = formRow.querySelector('.product-qte').value;
        const puht = parseFloat(formRow.querySelector('.product-puht').value) || 0;
        const remise = formRow.querySelector('.product-remise').value;
        const tva = formRow.querySelector('.product-tva').value;
        const montant = formRow.querySelector('.product-montant').textContent;

        // Only add row if there's data
        if (ref || designation || qte > 0) {
            const templateRow = document.createElement('tr');
            templateRow.innerHTML = `
                <td>${ref}</td>
                <td>${designation}</td>
                <td style="text-align: center;">${qte}</td>
                <td style="text-align: right;">${puht.toFixed(3)}</td>
                <td style="text-align: center;">${remise}${remise ? '%' : ''}</td>
                <td style="text-align: center;">${tva}${tva ? '%' : ''}</td>
                <td style="text-align: right; font-weight: 600;">${montant}</td>
            `;
            templateTableBody.appendChild(templateRow);
        }
    });

    // Populate TVA detail table
    const templateTvaTableBody = document.getElementById('templateTvaDetailTableBody');
    templateTvaTableBody.innerHTML = '';

    if (window.invoiceData && window.invoiceData.tvaGroups) {
        Object.values(window.invoiceData.tvaGroups).forEach(group => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${group.base.toFixed(3)}</td>
                <td>${group.rate}%</td>
                <td>${group.amount.toFixed(3)}</td>
            `;
            templateTvaTableBody.appendChild(row);
        });
    }

    // Populate summary with Remise Facture
    if (window.invoiceData) {
        document.getElementById('templateTotalHT').textContent = window.invoiceData.totalHT.toFixed(3);

        // Show Remise Facture if it exists
        const remiseFactureElement = document.getElementById('templateRemiseFacture');
        console.log('Remise Facture Element:', remiseFactureElement);
        if (remiseFactureElement) {
            if (window.invoiceData.remiseFacture > 0) {
                remiseFactureElement.textContent = window.invoiceData.remiseFactureAmount.toFixed(3);
            } else {
                remiseFactureElement.textContent = '0.000';
            }
        }

        document.getElementById('templateTotalTVA').textContent = window.invoiceData.totalTVA.toFixed(3);
        document.getElementById('templateNetAPayer').textContent = window.invoiceData.netAPayer.toFixed(3);

        // Update amount in words
        const amountWords = numberToFrenchWords(window.invoiceData.netAPayer);
        document.getElementById('templateAmountInWords').textContent = amountWords.charAt(0).toUpperCase() + amountWords.slice(1) + ' dinars';
    }
}


// Export to PDF using browser print (FIXED VERSION)
function exportToPDF(event) {
    // Prevent any default form submission
    if (event && typeof event.preventDefault === 'function') {
        event.preventDefault();
    }

    // Validate required fields
    const clientName = document.getElementById('clientName').value.trim();
    const clientAddress = document.getElementById('clientAddress').value.trim();

    if (!clientName || !clientAddress) {
        alert('Veuillez remplir le nom et l\'adresse du client avant d\'exporter.');
        return;
    }

    const rows = document.querySelectorAll('#productRows tr');
    let hasProduct = false;
    rows.forEach(row => {
        const qte = parseFloat(row.querySelector('.product-qte').value) || 0;
        const puht = parseFloat(row.querySelector('.product-puht').value) || 0;
        if (qte > 0 && puht > 0) {
            hasProduct = true;
        }
    });

    if (!hasProduct) {
        alert('Veuillez ajouter au moins un produit avec quantité et prix.');
        return;
    }

    // Populate template with form data immediately
    populateTemplate();

    // Use requestAnimationFrame to ensure DOM is updated before printing
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            window.print();
        });
    });
}


// Create a new invoice
function newInvoice() {
    const confirmed = confirm('Créer une nouvelle facture? Les données actuelles seront effacées.');
    if (!confirmed) return;

    // Increment invoice counter
    invoiceCounter++;
    updateInvoiceNumber();

    // Clear client info
    document.getElementById('clientName').value = '';
    document.getElementById('clientAddress').value = '';
    document.getElementById('matFiscal').value = '';
    document.getElementById('paymentMethod').value = 'ESP';

    // Clear Remise Facture if it exists
    const remiseFactureInput = document.getElementById('remiseFacture');
    if (remiseFactureInput) {
        remiseFactureInput.value = '0';
    }

    // Set today's date
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('invoiceDate').value = today;

    // Clear all product rows
    const tbody = document.getElementById('productRows');
    tbody.innerHTML = '';

    // Add first product row
    addProductRow();

    // Reset totals
    calculateTotals();

    // Scroll to top
    window.scrollTo(0, 0);
}


// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeApp);
