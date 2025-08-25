// Paste your firebaseConfig here
const firebaseConfig = {
  apiKey: "AIzaSyDqIM8Ae6V6G7FZGHfdalYy-gfeibEdFcQ",
  authDomain: "saftey-portal-jindal.firebaseapp.com",
  projectId: "saftey-portal-jindal",
  storageBucket: "saftey-portal-jindal.firebasestorage.app",
  messagingSenderId: "19478395679",
  appId: "1:19478395679:web:fc129ad3ea27f4b8ec4e2a",
  measurementId: "G-NCXXRKGB1W"
};
    // ...

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

document.addEventListener('DOMContentLoaded', () => {
    const incidentForm = document.getElementById('incidentForm');
    const incidentList = document.getElementById('incidentList');
    const modal = document.getElementById('detailsModal');
    const modalBody = document.getElementById('modalBody');
    const closeButton = document.querySelector('.close-button');
    const adminLoginBtn = document.getElementById('adminLoginBtn');
    const sendResponseBtn = document.getElementById('sendResponseBtn');
    const managerResponseText = document.getElementById('managerResponse');
    const filterControls = document.getElementById('filter-controls');

    let allIncidents = [];
    let currentUnsubscribe = null;

    adminLoginBtn.addEventListener('click', () => {
        const password = prompt('Enter Manager Password:');
        if (password === 'JSPL2025') {
            alert('Access Granted. Welcome, Manager.');
            document.body.classList.add('manager-view');
            adminLoginBtn.style.display = 'none';
        } else {
            alert('Access Denied. Incorrect Password.');
        }
    });

    const listenForIncidents = (filterType) => {
        if (currentUnsubscribe) { currentUnsubscribe(); }
        if (!filterType) {
            incidentList.innerHTML = '<p>Please select a category above to view incidents.</p>';
            return;
        }
        let query = db.collection("incidents").where("type", "==", filterType).orderBy("timestamp", "desc");
        currentUnsubscribe = query.onSnapshot((snapshot) => {
            allIncidents = [];
            incidentList.innerHTML = '';
            if (snapshot.empty) {
                incidentList.innerHTML = `<p>No incidents found for the "${filterType}" category.</p>`;
            } else {
                snapshot.forEach(doc => {
                    const incident = doc.data();
                    incident.id = doc.id;
                    allIncidents.push(incident);
                    const statusClass = `status-${incident.status.toLowerCase()}`;
                    const card = document.createElement('div');
                    card.className = `incident-card ${statusClass}`;
                    card.innerHTML = `<div><h3>${incident.type} at ${incident.location}</h3><p>Status: <span class="status ${statusClass}">${incident.status}</span></p></div><button class="details-btn" data-id="${incident.id}">View & Respond</button>`;
                    incidentList.appendChild(card);
                });
            }
        });
    };

    filterControls.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') {
            const filterValue = e.target.dataset.filter;
            document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
            e.target.classList.add('active');
            listenForIncidents(filterValue);
        }
    });

    incidentForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newIncident = {
            email: document.getElementById('reporterEmail').value,
            location: document.getElementById('location').value,
            type: document.getElementById('incidentType').value,
            description: document.getElementById('description').value,
            reportedOn: new Date().toLocaleString(),
            status: 'Open',
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        };
        db.collection("incidents").add(newIncident)
            .then(() => { alert('Thank you! Your report has been submitted.'); incidentForm.reset(); })
            .catch((error) => console.error("Error adding document: ", error));
    });

    const openModal = (incidentId) => {
        const incident = allIncidents.find(inc => inc.id === incidentId);
        if (incident) {
            modalBody.innerHTML = `<p><strong>Reporter Email:</strong> ${incident.email}</p><p><strong>Location:</strong> ${incident.location}</p><p><strong>Reported On:</strong> ${incident.reportedOn}</p><p><strong>Description:</strong> ${incident.description}</p><p><strong>Status:</strong> ${incident.status}</p>`;
            sendResponseBtn.setAttribute('data-id', incident.id);
            document.querySelector('.response-section').style.display = incident.status === 'Closed' ? 'none' : 'block';
            managerResponseText.value = '';
            modal.style.display = 'block';
        }
    };

    incidentList.addEventListener('click', (e) => {
        if (e.target.classList.contains('details-btn')) {
            openModal(e.target.getAttribute('data-id'));
        }
    });

    sendResponseBtn.addEventListener('click', () => {
        const incidentId = sendResponseBtn.getAttribute('data-id');
        const incident = allIncidents.find(inc => inc.id === incidentId);
        if (incident) {
            db.collection("incidents").doc(incidentId).update({ status: 'Closed' })
            .then(() => {
                const managerResponse = managerResponseText.value;
                const subject = `Update on your Safety Report (ID: ${incident.id})`;
                const body = `Hello,\n\nThis is an update regarding the incident you reported:\n- Location: ${incident.location}\n- Details: ${incident.description}\n\nManager's Response:\n${managerResponse || "The issue has been reviewed and closed."}\n\nRegards,\nJSPL Safety Team`;
                window.location.href = `mailto:${incident.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                setTimeout(() => { modal.style.display = 'none'; }, 500);
            }).catch(error => console.error("Error updating document:", error));
        }
    });
    
    const closeModal = () => { modal.style.display = 'none'; };
    closeButton.addEventListener('click', closeModal);
    window.addEventListener('click', (e) => { if (e.target === modal) { closeModal(); } });
});