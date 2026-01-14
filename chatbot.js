document.addEventListener('DOMContentLoaded', function () {
    const toggle = document.getElementById('chatbot-toggle');
    const closeBtn = document.getElementById('chatbot-close');
    const widget = document.getElementById('chatbot');
    const form = document.getElementById('chatbot-form');
    const input = document.getElementById('chatbot-input');
    const messages = document.getElementById('chatbot-messages');

    function appendMessage(text, sender = 'bot') {
        const el = document.createElement('div');
        el.className = 'chatbot-message ' + sender;
        el.textContent = text;
        messages.appendChild(el);
        messages.scrollTop = messages.scrollHeight;
    }

    toggle.addEventListener('click', () => {
        widget.classList.toggle('open');
        input.focus();
    });

    closeBtn.addEventListener('click', () => {
        widget.classList.remove('open');
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        appendMessage(text, 'user');
        input.value = '';

        // Envoi au backend
        fetch('../backend/api/chatbot/respond.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: text })
        }).then(r => r.json()).then(data => {
            if (data && data.success) {
                appendMessage(data.data.reply || 'Désolé, je n\'ai pas compris.');
            } else {
                appendMessage('Erreur du service de chat.');
            }
        }).catch(err => {
            appendMessage('Erreur réseau lors de l\'appel au chatbot.');
            console.error(err);
        });
    });

    // Message de bienvenue
    appendMessage('Bonjour ! Je peux vous aider à trouver ou gérer vos rendez-vous.');
});
