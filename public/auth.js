document.addEventListener('DOMContentLoaded', () => {
    const authContainer = document.getElementById('auth-container');

    function renderLogin() {
        authContainer.innerHTML = `
            <h2 class="text-2xl font-bold text-center text-gray-800 mb-6">Login to Your Farm</h2>
            <form id="login-form">
                <input type="email" id="login-email" placeholder="Email" class="w-full p-3 border border-gray-300 rounded-lg text-lg mb-4 focus:outline-none focus:ring-2 focus:ring-green-500" required>
                <input type="password" id="login-password" placeholder="Password" class="w-full p-3 border border-gray-300 rounded-lg text-lg mb-4 focus:outline-none focus:ring-2 focus:ring-green-500" required>
                <button type="submit" class="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition-colors w-full">Login</button>
            </form>
            <p class="text-center mt-4 text-sm">New here? <a href="#" id="show-register" class="text-green-600 font-semibold">Create an account</a></p>
            <p id="login-error" class="text-red-500 text-sm mt-2 h-4"></p>
        `;
        document.getElementById('show-register').addEventListener('click', renderRegister);
        document.getElementById('login-form').addEventListener('submit', handleLogin);
    }

    function renderRegister() {
        authContainer.innerHTML = `
            <h2 class="text-2xl font-bold text-center text-gray-800 mb-6">Create Your Account</h2>
            <form id="register-form">
                <input type="email" id="register-email" placeholder="Email" class="w-full p-3 border border-gray-300 rounded-lg text-lg mb-4 focus:outline-none focus:ring-2 focus:ring-green-500" required>
                <input type="password" id="register-password" placeholder="Password" class="w-full p-3 border border-gray-300 rounded-lg text-lg mb-4 focus:outline-none focus:ring-2 focus:ring-green-500" required>
                <button type="submit" class="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700 transition-colors w-full">Register</button>
            </form>
            <p class="text-center mt-4 text-sm">Already have an account? <a href="#" id="show-login" class="text-green-600 font-semibold">Login here</a></p>
            <p id="register-error" class="text-red-500 text-sm mt-2 h-4"></p>
        `;
        document.getElementById('show-login').addEventListener('click', renderLogin);
        document.getElementById('register-form').addEventListener('submit', handleRegister);
    }

    async function handleLogin(e) {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorP = document.getElementById('login-error');
        errorP.textContent = '';

        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            localStorage.setItem('farmerId', data.farmerId);
            if (data.hasOnboarded) {
                window.location.href = '/dashboard.html';
            } else {
                window.location.href = '/onboarding.html';
            }
        } catch (err) {
            errorP.textContent = err.message;
        }
    }

    async function handleRegister(e) {
        e.preventDefault();
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        const errorP = document.getElementById('register-error');
        errorP.textContent = '';

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message);

            localStorage.setItem('farmerId', data.farmerId);
            window.location.href = '/onboarding.html';
        } catch (err) {
            errorP.textContent = err.message;
        }
    }

    renderLogin();
});
