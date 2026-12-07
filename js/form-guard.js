/* ============================================
   PROTECCIÓN BÁSICA ANTI-SPAM DE FORMULARIOS
   Filtra bots sencillos antes de llamar a Formspree / Make / Apps Script:
   - Campo trampa (honeypot) invisible para personas.
   - Tiempo mínimo para rellenar el formulario.
   - Pausa entre envíos desde el mismo navegador.
   Nota: es una primera barrera en el navegador. La protección real
   debe estar también en el servicio que recibe los datos.
   ============================================ */

(function () {
    function createFormGuard(form, options) {
        const settings = Object.assign({
            honeypotName: 'website',
            minFillMs: 3000,
            cooldownMs: 60000,
            storageKey: 'cfeex-form-' + (form.id || 'form')
        }, options);
        const loadedAt = Date.now();

        const readLastSent = () => {
            try {
                return parseInt(localStorage.getItem(settings.storageKey), 10) || 0;
            } catch (error) {
                return 0;
            }
        };

        // Milisegundos que faltan para poder volver a enviar (0 si ya se puede)
        const remainingCooldownMs = () => {
            const elapsed = Date.now() - readLastSent();
            if (elapsed < 0) {
                // El reloj del equipo se ha atrasado: se reinicia el minuto desde ahora
                try { localStorage.setItem(settings.storageKey, String(Date.now())); } catch (error) { /* sin almacenamiento */ }
                return settings.cooldownMs;
            }
            return Math.max(0, settings.cooldownMs - elapsed);
        };

        return {
            honeypotName: settings.honeypotName,
            remainingCooldownMs,

            // 'ok' | 'bot' | 'too_fast' | 'cooldown'
            check() {
                const trap = form.elements[settings.honeypotName];
                if (trap && trap.value.trim() !== '') return 'bot';
                if (Date.now() - loadedAt < settings.minFillMs) return 'too_fast';
                if (remainingCooldownMs() > 0) return 'cooldown';
                return 'ok';
            },

            markSent() {
                try {
                    localStorage.setItem(settings.storageKey, String(Date.now()));
                } catch (error) {
                    /* almacenamiento no disponible: se ignora */
                }
            },

            // Elimina espacios sobrantes y caracteres de control de un texto
            clean(value, maxLength) {
                return String(value || '')
                    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
                    .trim()
                    .slice(0, maxLength || 2000);
            }
        };
    }

    window.createFormGuard = createFormGuard;
})();
