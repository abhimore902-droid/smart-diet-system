// Base API URL
const API_URL = 'api.php';

// Auth Logic
async function signup() {
    const username = document.getElementById("regUsername").value;
    const password = document.getElementById("regPassword").value;

    if (!username || !password) return;

    const res = await fetch(`${API_URL}?action=signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const result = await res.json();

    if (result.success) {
        alert("Account created successfully! Please login.");
        window.location.href = 'login.html';
    } else {
        alert(result.message);
    }
}

async function login() {
    const username = document.getElementById("loginUsername").value;
    const password = document.getElementById("loginPassword").value;

    const res = await fetch(`${API_URL}?action=login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    const result = await res.json();

    if (result.success) {
        localStorage.setItem('currentUser', result.username); // Still used for display
        window.location.href = 'dashboard.html';
    } else {
        alert(result.message);
    }
}

async function logout() {
    await fetch(`${API_URL}?action=logout`);
    localStorage.removeItem('currentUser');
    window.location.href = 'index.html';
}

// Data Handling
async function addWater() {
    const user = localStorage.getItem('currentUser');
    let water = parseInt(localStorage.getItem(`water_${user}`) || "0");
    water++;
    localStorage.setItem(`water_${user}`, water);
    
    if (document.getElementById("dashWater")) {
        document.getElementById("dashWater").innerText = `${water} Glasses`;
    }
}

async function updateDashboard() {
    const user = localStorage.getItem('currentUser');
    const res = await fetch(`${API_URL}?action=get_reports`);
    const reports = await res.json();
    
    const water = localStorage.getItem(`water_${user}`) || "0";

    if (reports.length > 0) {
        const last = reports[reports.length - 1];
        document.getElementById("dashBMI").innerText = last.bmi;
        document.getElementById("dashWeight").innerText = `${last.weight} kg`;
    }
    document.getElementById("dashWater").innerText = `${water} Glasses`;
}

// Nutrition Logic
async function generateAdvancedPlan() {
    const user = localStorage.getItem('currentUser') || 'User';
    const age = parseInt(document.getElementById("pAge").value);
    const weight = parseFloat(document.getElementById("pWeight").value);
    const height = parseFloat(document.getElementById("pHeight").value);
    const gender = document.getElementById("pGender").value;
    const goal = document.getElementById("pGoal").value;
    const activity = parseFloat(document.getElementById("pActivity").value);

    let bmr = (10 * weight) + (6.25 * height) - (5 * age);
    bmr = (gender === 'male') ? bmr + 5 : bmr - 161;
    let tdee = bmr * activity;

    let targetCalories = tdee;
    if (goal === 'loss') targetCalories -= 500;
    else if (goal === 'gain') targetCalories += 400;

    const bmi = (weight / ((height / 100) ** 2)).toFixed(1);
    let status = (bmi < 18.5) ? "Underweight" : (bmi < 25) ? "Normal" : "Overweight";

    const protein = ((targetCalories * 0.3) / 4).toFixed(0);
    const fats = ((targetCalories * 0.25) / 9).toFixed(0);
    const carbs = ((targetCalories * 0.45) / 4).toFixed(0);

    // Save to Database
    await fetch(`${API_URL}?action=save_report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            date: new Date().toLocaleDateString(),
            weight, bmi, status 
        })
    });

    const resultHTML = `
        <div class="card" style="border-left: 5px solid var(--primary); animation: slideIn 0.5s ease;">
            <h2 style="margin-bottom: 1rem;">Personalized Plan for ${user}</h2>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 2rem;">
                <div style="background: var(--bg-light); padding: 1rem; border-radius: 8px;">
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Daily Calories</p>
                    <h3 style="color: var(--primary);">${Math.round(targetCalories)} kcal</h3>
                </div>
                <div style="background: var(--bg-light); padding: 1rem; border-radius: 8px;">
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Protein</p>
                    <h3>${protein}g</h3>
                </div>
                <div style="background: var(--bg-light); padding: 1rem; border-radius: 8px;">
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Carbs</p>
                    <h3>${carbs}g</h3>
                </div>
                <div style="background: var(--bg-light); padding: 1rem; border-radius: 8px;">
                    <p style="font-size: 0.8rem; color: var(--text-muted);">Fats</p>
                    <h3>${fats}g</h3>
                </div>
            </div>
            <h3>Meal Recommendations 🥗</h3>
            <div class="dashboard-grid" style="padding: 1rem 0;">
                <div class="card" style="box-shadow: none; border: 1px solid #e2e8f0;">
                    <h4>Breakfast</h4>
                    <p style="font-size: 0.9rem; color: var(--text-muted);">${goal === 'gain' ? 'Oatmeal with protein powder & nuts' : 'Scrambled egg whites with spinach'}</p>
                </div>
                <div class="card" style="box-shadow: none; border: 1px solid #e2e8f0;">
                    <h4>Lunch</h4>
                    <p style="font-size: 0.9rem; color: var(--text-muted);">Grilled chicken/Tofu with quinoa and broccoli</p>
                </div>
                <div class="card" style="box-shadow: none; border: 1px solid #e2e8f0;">
                    <h4>Dinner</h4>
                    <p style="font-size: 0.9rem; color: var(--text-muted);">Baked fish/Lentils with sweet potato and salad</p>
                </div>
            </div>
        </div>
    `;
    document.getElementById("planResult").innerHTML = resultHTML;
}

// Charts
async function showChart() {
    const canvas = document.getElementById('weightChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const res = await fetch(`${API_URL}?action=get_reports`);
    const reports = await res.json();

    if (reports.length === 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.font = "14px Inter"; ctx.fillStyle = "#64748b"; ctx.textAlign = "center";
        ctx.fillText("No weight data yet.", canvas.width / 2, canvas.height / 2);
        return;
    }

    const labels = reports.slice(-7).map(r => r.date);
    const data = reports.slice(-7).map(r => r.weight);

    if (window.myChart) window.myChart.destroy();
    window.myChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Weight (kg)',
                data: data,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: '#10b981'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: false, grid: { color: '#f1f5f9' }, ticks: { callback: v => v + 'kg' } },
                x: { grid: { display: false } }
            }
        }
    });
}

async function showFullChart() {
    const canvas = document.getElementById('fullWeightChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const res = await fetch(`${API_URL}?action=get_reports`);
    const reports = await res.json();

    if (reports.length === 0) return;

    const labels = reports.map(r => r.date);
    const data = reports.map(r => r.weight);

    if (window.myFullChart) window.myFullChart.destroy();
    window.myFullChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Weight History (kg)',
                data: data,
                borderColor: '#10b981',
                pointBackgroundColor: '#10b981',
                tension: 0.3,
                fill: false
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

async function showFullReport() {
    const res = await fetch(`${API_URL}?action=get_reports`);
    const reports = await res.json();
    const tableBody = document.querySelector("#historyTable tbody");

    if (!tableBody) return;
    tableBody.innerHTML = "";

    reports.reverse().forEach(r => {
        tableBody.innerHTML += `<tr><td>${r.date}</td><td>${r.weight} kg</td><td>${r.bmi}</td></tr>`;
    });

    showDietReport();
}

async function showDietReport() {
    const res = await fetch(`${API_URL}?action=get_meals`);
    const mealLogs = await res.json();
    const tableBody = document.querySelector("#dietHistoryTable tbody");

    if (!tableBody) return;
    tableBody.innerHTML = "";

    mealLogs.forEach(m => {
        tableBody.innerHTML += `<tr><td>${m.date}</td><td>${m.type}</td><td>${m.item}</td><td>${m.calories} kcal</td></tr>`;
    });
}