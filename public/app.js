// ==========================================
// CONFIGURATION: Set the Certificate Event Release Date
// ==========================================
const CERTIFICATE_RELEASE_DATE = "2026-01-01"; // Past date for presentation demo validation

let currentStudentSession = null;

document.addEventListener("DOMContentLoaded", () => {
    const regForm = document.getElementById("regForm");
    if (regForm) {
        regForm.addEventListener("submit", handleRegistration);
        document.getElementById("backBtn").addEventListener("click", () => switchStep(1));
        document.getElementById("verifyPayBtn").addEventListener("click", simulatePaymentVerification);
    }
});

function switchStep(stepNumber) {
    document.querySelectorAll('.step-content').forEach(el => el.classList.remove('active'));
    document.getElementById(`step${stepNumber}`).classList.add('active');
    updateBadges(stepNumber);
}

function updateBadges(step) {
    ['step1', 'step2', 'step3'].forEach((st, idx) => {
        const badge = document.getElementById(`${st}-badge`);
        if (!badge) return;
        if (idx + 1 === step) {
            badge.className = "flex items-center space-x-2 text-sm font-semibold text-red-600";
        } else if (idx + 1 < step) {
            badge.className = "flex items-center space-x-2 text-sm font-semibold text-emerald-600";
        } else {
            badge.className = "flex items-center space-x-2 text-sm font-semibold text-gray-400";
        }
    });
}

function handleRegistration(e) {
    e.preventDefault();
    const checkboxes = document.querySelectorAll('input[name="events"]:checked');
    if(checkboxes.length === 0) {
        alert("Please select at least one event to register.");
        return;
    }

    let selectedEvents = [];
    let totalFee = 0;

    checkboxes.forEach(cb => {
        selectedEvents.push(cb.parentNode.querySelector('span').innerText);
        totalFee += parseInt(cb.getAttribute('data-fee'));
    });

    currentStudentSession = {
        id: document.getElementById('rollNo').value.trim().toUpperCase(),
        name: document.getElementById('studentName').value.trim(),
        branch: document.getElementById('branch').value.toUpperCase(),
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        events: selectedEvents,
        totalPaid: totalFee,
        paymentStatus: "Pending",
        certDownloaded: "Locked"
    };

    saveToDatabase(currentStudentSession);
    document.getElementById('totalAmountDisplay').innerText = `₹${totalFee.toFixed(2)}`;
    switchStep(2);
}

function simulatePaymentVerification() {
    alert("Payment verified successfully!");
    if (currentStudentSession) {
        currentStudentSession.paymentStatus = "Paid Verified";
        const today = new Date();
        const releaseDate = new Date(CERTIFICATE_RELEASE_DATE);
        currentStudentSession.certDownloaded = (today >= releaseDate) ? "Unlocked" : "Locked Date";
        saveToDatabase(currentStudentSession);
    }
    buildCertificateModule();
    switchStep(3);
}

function buildCertificateModule() {
    const container = document.getElementById('certificateContainer');
    if (!container) return;
    container.innerHTML = '';

    const today = new Date();
    const releaseDate = new Date(CERTIFICATE_RELEASE_DATE);
    const isUnlocked = today >= releaseDate;

    currentStudentSession.events.forEach(eventName => {
        const itemDiv = document.createElement('div');
        itemDiv.className = "flex items-center justify-between p-4 border rounded-xl " + (isUnlocked ? "border-emerald-200 bg-emerald-50/50" : "border-gray-200 bg-gray-50 text-gray-400");
        
        let actionButton = isUnlocked ? 
            `<button onclick="viewCertificate('${currentStudentSession.name}', '${currentStudentSession.id}', '${eventName}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs px-4 py-2 rounded font-medium shadow-sm transition">View Certificate</button>` :
            `<span class="text-xs bg-gray-200 text-gray-500 font-semibold px-3 py-1.5 rounded cursor-not-allowed">Locked</span>`;

        itemDiv.innerHTML = `
            <div class="flex items-center space-x-3">
                <span class="text-xl">${isUnlocked ? '📜' : '🔒'}</span>
                <div>
                    <p class="text-sm font-semibold text-gray-800">${eventName}</p>
                </div>
            </div>
            <div>${actionButton}</div>
        `;
        container.appendChild(itemDiv);
    });
}

function viewCertificate(name, roll, event) {
    document.getElementById('certStudentName').innerText = name;
    document.getElementById('certRollNo').innerText = `Roll No: ${roll}`;
    document.getElementById('certEventName').innerText = event;
    document.getElementById('certificateModal').classList.remove('hidden');
}

function closeCertificate() {
    document.getElementById('certificateModal').classList.add('hidden');
}

// ==========================================
// CENTRAL NETWORK SERVER LAYER
// ==========================================

// Sends student data over the network to your server.js
function saveToDatabase(studentObj) {
    fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(studentObj)
    })
    .then(res => res.json())
    .then(data => console.log('Saved to central server:', data))
    .catch(err => console.error('Network Error:', err));
}

// Fetches EVERYONE'S records from the server to display on your admin screen
function renderAdminTable() {
    const tbody = document.getElementById('adminTableBody');
    if (!tbody) return;
    
    fetch('/api/admin/records')
        .then(res => res.json())
        .then(db => {
            tbody.innerHTML = '';
            let paidCount = 0, pendingCount = 0, totalRev = 0;

            if (db.length === 0) {
                tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-slate-500 italic">No registrations logged in the server yet.</td></tr>`;
                return;
            }

            db.forEach(student => {
                if(student.paymentStatus === "Paid Verified") { 
                    paidCount++; 
                    totalRev += student.totalPaid; 
                } else { 
                    pendingCount++; 
                }

                const row = document.createElement('tr');
                row.className = "hover:bg-slate-800/40 transition border-b border-slate-800";
                row.innerHTML = `
                    <td class="p-4"><div class="font-bold text-white">${student.name}</div><div class="text-[10px] text-slate-400">${student.email}</div></td>
                    <td class="p-4 font-mono text-amber-400 font-semibold">${student.id}</td>
                    <td class="p-4 uppercase text-slate-400">${student.branch}</td>
                    <td class="p-4 text-slate-300 text-[11px]">${student.events.join(', ')}</td>
                    <td class="p-4"><span class="px-2.5 py-1 rounded-full text-[10px] font-bold ${student.paymentStatus === 'Paid Verified' ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800' : 'bg-amber-950/80 text-amber-400 border border-amber-800'}">${student.paymentStatus} (₹${student.totalPaid})</span></td>
                    <td class="p-4 text-[11px] font-medium ${student.certDownloaded === 'Unlocked' ? 'text-emerald-400' : 'text-slate-500'}">${student.certDownloaded}</td>
                `;
                tbody.appendChild(row);
            });

            // Update Dashboard Counters
            document.getElementById('countTotal').innerText = db.length;
            document.getElementById('countPaid').innerText = paidCount;
            document.getElementById('countPending').innerText = pendingCount;
            document.getElementById('countRevenue').innerText = `₹${totalRev}`;
        })
        .catch(err => {
            tbody.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-red-400 font-mono">Error fetching server records.</td></tr>`;
        });
}

// Clear local server variables (wipes current runtime session)
function clearDatabase() {
    alert("Database clearing requires server restart or a dedicated delete endpoint.");
}