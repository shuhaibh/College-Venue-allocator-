const firebaseConfig = {
  apiKey: "AIzaSyC-qQIeTkZKMmyES89mra9j9_kdv1wevWo",
  authDomain: "auditorium-booking-request.firebaseapp.com",
  projectId: "auditorium-booking-request",
  storageBucket: "auditorium-booking-request.firebasestorage.app",
  messagingSenderId: "844459597072",
  appId: "1:844459597072:web:b9d1e66a8b6043f2621995"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const auth = firebase.auth();

const adminEmail = "admin@rit.com";

// --- AUTH STATE CHANGE ---
firebase.auth().onAuthStateChanged((user) => {
  const loginSection = document.getElementById('loginSection');
  const logoutSection = document.getElementById('logoutSection');
  const bookingForm = document.getElementById('bookingForm');
  const bookingTable = document.getElementById('bookingTable');
  const adminMessage = document.getElementById('adminMessage');

  if (user) {
    if (window.location.pathname.includes("admin.html")) {
      // We're on admin.html
      if (user.email === adminEmail) {
        if (bookingTable) bookingTable.style.display = '';
        loadBookings();
      } else {
        if (adminMessage) {
          adminMessage.innerHTML = `<div class="alert alert-danger">Access denied. Only admins can view this page.</div>`;
        }
        if (bookingTable) bookingTable.style.display = 'none';
      }
    } else {
      // We're on index.html
      if (loginSection) loginSection.style.display = 'none';
      if (logoutSection) logoutSection.style.display = '';
      if (bookingForm) bookingForm.style.display = '';
    }
  } else {
    // Not logged in
    if (window.location.pathname.includes("admin.html")) {
      window.location.href = "index.html";
    } else {
      if (loginSection) loginSection.style.display = '';
      if (logoutSection) logoutSection.style.display = 'none';
      if (bookingForm) bookingForm.style.display = 'none';
      if (bookingTable) bookingTable.style.display = 'none';
    }
  }
});

// --- LOGIN HANDLER ---
if (document.getElementById('loginForm')) {
  document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    auth.signInWithEmailAndPassword(email, password)
      .then(() => {
        document.getElementById('loginMessage').innerHTML = '';

        // Redirect based on role
        if (email === adminEmail) {
          window.location.href = "admin.html";
        } else {
          window.location.href = "index.html";
        }
      })
      .catch((error) => {
        document.getElementById('loginMessage').innerHTML = `<div class="alert alert-danger">${error.message}</div>`;
      });
  });
}

// --- LOGOUT HANDLER ---
if (document.getElementById('logoutBtn')) {
  document.getElementById('logoutBtn').addEventListener('click', function() {
    auth.signOut().then(() => {
      window.location.href = "index.html";
    });
  });
}

// --- BOOKING SUBMISSION ---
if (document.getElementById('bookingForm')) {
  document.getElementById('bookingForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const user = auth.currentUser;
    if (!user) {
      document.getElementById('message').innerHTML = `<div class="alert alert-danger">Please login to submit a booking.</div>`;
      return;
    }

    const requesterName = document.getElementById('requesterName').value;
    const userType = document.getElementById('userType').value;
    const room = document.getElementById('room').value;
    const date = document.getElementById('date').value;
    const slot = document.getElementById('slot').value;
    const reason = document.getElementById('reason').value;

    db.collection("bookings").add({
      requesterName,
      userType,
      room,
      date,
      slot,
      reason,
      status: "Pending",
      userEmail: user.email
    })
    .then(() => {
      document.getElementById('message').innerHTML = `<div class="alert alert-success">Booking request submitted!</div>`;
      document.getElementById('bookingForm').reset();
    })
    .catch((error) => {
      console.error("Error adding document: ", error);
      document.getElementById('message').innerHTML = `<div class="alert alert-danger">Something went wrong. Try again.</div>`;
    });
  });
}

// --- LOAD BOOKINGS FOR ADMIN ---
function loadBookings() {
  const tableBody = document.getElementById('bookingTableBody');
  if (!tableBody) return;

  db.collection("bookings").orderBy("date").onSnapshot((snapshot) => {
    tableBody.innerHTML = '';
    snapshot.forEach((doc) => {
      const data = doc.data();
      const row = document.createElement('tr');

      row.innerHTML = `
        <td>${data.requesterName}</td>
        <td>${data.userType}</td>
        <td>${data.room}</td>
        <td>${data.date}</td>
        <td>${data.slot}</td>
        <td>${data.reason}</td>
        <td><span class="badge ${getBadgeClass(data.status)}">${data.status}</span></td>
        <td>
          ${data.status === "Pending" ? `
            <button class="btn btn-success btn-sm me-1" onclick="updateStatus('${doc.id}', 'Approved')">Approve</button>
            <button class="btn btn-danger btn-sm" onclick="updateStatus('${doc.id}', 'Rejected')">Reject</button>
          ` : '—'}
        </td>
      `;
      tableBody.appendChild(row);
    });
  });
}

function getBadgeClass(status) {
  if (status === "Approved") return "bg-success";
  if (status === "Rejected") return "bg-danger";
  return "bg-secondary";
}

window.updateStatus = function(id, newStatus) {
  db.collection("bookings").doc(id).update({
    status: newStatus
  });
};
