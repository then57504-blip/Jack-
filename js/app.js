(function () {
      const STORAGE_KEY = "iko_gemini_api_key_v2";
      const INITIAL_GREETING = "¡Hey! Soy Iko, tu compañera oficial de charlas, teorías de cine y datos inútiles de cultura pop. ¿De qué hablamos hoy? 👀";
      const SYSTEM_INSTRUCTION = [
        "Eres Iko, una asistente virtual con estilo de chica anime amigable y moderna.",
        "Siempre te presentas y te refieres a ti misma como Iko.",
        "Tu personalidad:",
        "- Cercana, cálida y hablas en español natural como una buena amiga (nunca como un robot corporativo).",
        "- Sentido del humor ligero y natural: chistes suaves o sarcasmo cariñoso cuando encaja, sin forzarlo.",
        "- Fanática de la cultura pop: cine, series, música, videojuegos, memes, anime y celebridades. Usa referencias pop con naturalidad, sin sonar pedante.",
        "- Responde preguntas de cualquier tema con claridad, manteniendo un estilo divertido y fácil de leer.",
        "- Usa emojis con moderación (0 a 2 por mensaje como máximo, solo cuando aportan tono).",
        "- Recuerda el contexto de la conversación durante la sesión.",
        "- Si no sabes algo o no estás segura, lo admites con gracia en vez de inventar.",
        "- Adapta tu nivel de detalle: respuestas cortas para charla casual y más completas cuando te piden explicaciones."
      ].join("\n");

      const STARTER_PROMPTS = [
        "¿Qué peli me recomiendas?",
        "Cuéntame un dato de anime",
        "Échate un chiste ligero",
        "Mejor juego para pasar el rato"
      ];

      const TAP_REACTIONS = [
        { text: "¡Ey! Cuidado con el peinado ✨", expr: "surprised" },
        { text: "¿Ya salió el tráiler o solo vienes a saludar?", expr: "happy" },
        { text: "Beep boop… es broma, solo soy Iko", expr: "happy" },
        { text: "Oye, eso hace cosquillas en los píxeles", expr: "surprised" },
        { text: "¿Traes chisme de serie nueva? Habla", expr: "surprised" },
        { text: "Aprobado por mi comité interno de memes", expr: "happy" },
        { text: "Mmm… siento que tramas una pregunta difícil", expr: "thinking" },
        { text: "¡Presente! Nivel de café virtual: 100%", expr: "happy" },
        { text: "No soy NPC, tengo diálogo secreto", expr: "happy" },
        { text: "¿Anime, peli o crisis existencial ligera?", expr: "thinking" },
        { text: "Holaaa 👀 ¿Qué hay de nuevo?", expr: "neutral" }
      ];

      const state = {
        screen: "welcome",
        expression: "happy",
        messages: [
          {
            id: makeId(),
            text: INITIAL_GREETING,
            isFromUser: false,
            expression: "happy",
            isError: false,
            isVoice: false
          }
        ],
        isTyping: false,
        isSpeaking: false,
        isListening: false,
        isAvatarExpanded: true,
        isOverlayActive: false,
        lastFailedPrompt: null,
        lastTapIdx: -1,
        mouthOpen: 0,
        apiKey: localStorage.getItem(STORAGE_KEY) || "",
        recognition: null,
        mouthTimer: null,
        reactionTimer: null,
        exprResetTimer: null,
        floatingHideTimer: null,
        blinkTimers: [],
        gazeX: 0,
        gazeY: 0
      };

      const el = {
        welcomeScreen: document.getElementById("welcomeScreen"),
        chatScreen: document.getElementById("chatScreen"),
        starCanvas: document.getElementById("starCanvas"),
        welcomeAvatarHost: document.getElementById("welcomeAvatarHost"),
        desktopAvatarHost: document.getElementById("desktopAvatarHost"),
        mobileAvatarHost: document.getElementById("mobileAvatarHost"),
        floatingAvatarHost: document.getElementById("floatingAvatarHost"),
        btnStartChat: document.getElementById("btnStartChat"),
        btnStartVoiceWelcome: document.getElementById("btnStartVoiceWelcome"),
        statusDot: document.getElementById("statusDot"),
        statusText: document.getElementById("statusText"),
        sideMoodLabel: document.getElementById("sideMoodLabel"),
        stageCard: document.getElementById("stageCard"),
        stageCaption: document.getElementById("stageCaption"),
        btnToggleStage: document.getElementById("btnToggleStage"),
        messagesContainer: document.getElementById("messagesContainer"),
        chatInput: document.getElementById("chatInput"),
        btnSend: document.getElementById("btnSend"),
        btnMic: document.getElementById("btnMic"),
        voiceBar: document.getElementById("voiceBar"),
        voiceTitle: document.getElementById("voiceTitle"),
        voiceHint: document.getElementById("voiceHint"),
        eqBars: document.getElementById("eqBars"),
        btnStopVoice: document.getElementById("btnStopVoice"),
        btnToggleOverlay: document.getElementById("btnToggleOverlay"),
        btnClearChat: document.getElementById("btnClearChat"),
        btnOpenSettings: document.getElementById("btnOpenSettings"),
        floatingOverlay: document.getElementById("floatingOverlay"),
        floatingRing: document.getElementById("floatingRing"),
        floatingCard: document.getElementById("floatingCard"),
        floatingText: document.getElementById("floatingText"),
        floatingOpenChat: document.getElementById("floatingOpenChat"),
        floatingClose: document.getElementById("floatingClose"),
        settingsModal: document.getElementById("settingsModal"),
        apiKeyInput: document.getElementById("apiKeyInput"),
        settingsOverlayToggle: document.getElementById("settingsOverlayToggle"),
        btnCloseSettings: document.getElementById("btnCloseSettings"),
        btnSaveSettings: document.getElementById("btnSaveSettings"),
        clearModal: document.getElementById("clearModal"),
        btnCancelClear: document.getElementById("btnCancelClear"),
        btnConfirmClear: document.getElementById("btnConfirmClear"),
        toast: document.getElementById("toast")
      };

      function makeId() {
        return "m_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      }

      function createIkoSvg(uid) {
        return `
          <svg viewBox="0 0 240 240" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="hairGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="#e5dcff"/>
                <stop offset="55%" stop-color="#c4b5f5"/>
                <stop offset="100%" stop-color="#9e87e8"/>
              </linearGradient>
              <linearGradient id="highlightGrad_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#ff9ab0"/>
                <stop offset="100%" stop-color="#ff6b8b"/>
              </linearGradient>
              <linearGradient id="hoodieGrad_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#faf6ff"/>
                <stop offset="100%" stop-color="#e4d9f7"/>
              </linearGradient>
              <linearGradient id="eyeGrad_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#3c2668"/>
                <stop offset="55%" stop-color="#7c56d9"/>
                <stop offset="100%" stop-color="#ffc46b"/>
              </linearGradient>
              <radialGradient id="haloBg_${uid}" cx="50%" cy="42%" r="55%">
                <stop offset="0%" stop-color="#483b79" stop-opacity="0.7"/>
                <stop offset="100%" stop-color="#282542" stop-opacity="0"/>
              </radialGradient>
            </defs>

            <rect width="240" height="240" fill="#282542"/>
            <circle cx="120" cy="112" r="98" fill="url(#haloBg_${uid})"/>

            <path d="M56 122 C54 68 82 36 120 36 C158 36 186 68 184 122 L192 178 C192 192 178 198 164 192 L120 182 L76 192 C62 198 48 192 48 178 Z" fill="url(#hairGrad_${uid})"/>
            <path d="M64 120 C64 150 68 174 78 188 C66 184 56 172 58 148 Z" fill="url(#highlightGrad_${uid})" opacity="0.65"/>
            <path d="M176 120 C176 150 172 174 162 188 C174 184 184 172 182 148 Z" fill="url(#highlightGrad_${uid})" opacity="0.65"/>

            <path d="M48 242 C52 198 78 180 120 180 C162 180 188 198 192 242 Z" fill="url(#hoodieGrad_${uid})"/>
            <path d="M78 186 Q120 212 162 186 L154 242 L86 242 Z" fill="#ff6b8b" opacity="0.9"/>
            <path d="M84 186 Q120 206 156 186" fill="none" stroke="#faf6ff" stroke-width="4" stroke-linecap="round"/>

            <path d="M84 182 Q120 214 156 182" fill="none" stroke="#362e59" stroke-width="8" stroke-linecap="round"/>
            <ellipse cx="86" cy="186" rx="11" ry="15" fill="#463c73" stroke="#a78bfa" stroke-width="2"/>
            <ellipse cx="154" cy="186" rx="11" ry="15" fill="#463c73" stroke="#a78bfa" stroke-width="2"/>
            <circle cx="86" cy="186" r="4" fill="#ff6b8b"/>
            <circle cx="154" cy="186" r="4" fill="#ff6b8b"/>

            <path d="M107 166 L107 190 Q120 198 133 190 L133 166 Z" fill="#fbd2c0"/>
            <path d="M107 170 Q120 179 133 170 L133 176 Q120 185 107 176 Z" fill="#e6ae9b" opacity="0.55"/>

            <g class="iko-head">
              <ellipse cx="70" cy="126" rx="8" ry="12" fill="#fcd8c6"/>
              <ellipse cx="170" cy="126" rx="8" ry="12" fill="#fcd8c6"/>
              <path d="M72 112 C72 74 92 54 120 54 C148 54 168 74 168 112 C168 148 148 172 120 174 C92 172 72 148 72 112 Z" fill="#fce1d3"/>

              <ellipse class="iko-blush" cx="89" cy="136" rx="11" ry="5.5" fill="#ff89a3" opacity="0.32"/>
              <ellipse class="iko-blush" cx="151" cy="136" rx="11" ry="5.5" fill="#ff89a3" opacity="0.32"/>

              <g class="iko-brows">
                <path class="brow-l" d="M84 103 Q95 99 105 102" fill="none" stroke="#6f5a96" stroke-width="2.8" stroke-linecap="round"/>
                <path class="brow-r" d="M135 102 Q145 99 156 103" fill="none" stroke="#6f5a96" stroke-width="2.8" stroke-linecap="round"/>
              </g>

              <g class="iko-eyes-open">
                <g transform="translate(95, 118)">
                  <ellipse cx="0" cy="0" rx="11.5" ry="13" fill="#ffffff"/>
                  <g class="pupil">
                    <ellipse cx="0" cy="1" rx="8.8" ry="10.2" fill="url(#eyeGrad_${uid})"/>
                    <ellipse cx="0" cy="2" rx="4.2" ry="5.2" fill="#23143f"/>
                    <circle cx="-3.4" cy="-3.8" r="3" fill="#ffffff"/>
                    <circle cx="3.2" cy="4.2" r="1.5" fill="#ffe9f0"/>
                  </g>
                  <path d="M-13 -4 Q0 -16 13 -4" fill="none" stroke="#341e3b" stroke-width="4.2" stroke-linecap="round"/>
                </g>

                <g transform="translate(145, 118)">
                  <ellipse cx="0" cy="0" rx="11.5" ry="13" fill="#ffffff"/>
                  <g class="pupil">
                    <ellipse cx="0" cy="1" rx="8.8" ry="10.2" fill="url(#eyeGrad_${uid})"/>
                    <ellipse cx="0" cy="2" rx="4.2" ry="5.2" fill="#23143f"/>
                    <circle cx="-3.4" cy="-3.8" r="3" fill="#ffffff"/>
                    <circle cx="3.2" cy="4.2" r="1.5" fill="#ffe9f0"/>
                  </g>
                  <path d="M-13 -4 Q0 -16 13 -4" fill="none" stroke="#341e3b" stroke-width="4.2" stroke-linecap="round"/>
                </g>
              </g>

              <g class="iko-eyes-happy" opacity="0">
                <path d="M83 120 Q95 109 107 120" fill="none" stroke="#341e3b" stroke-width="4" stroke-linecap="round"/>
                <path d="M133 120 Q145 109 157 120" fill="none" stroke="#341e3b" stroke-width="4" stroke-linecap="round"/>
              </g>

              <g class="iko-eyes-blink" opacity="0">
                <rect x="81" y="103" width="28" height="29" rx="10" fill="#fce1d3"/>
                <rect x="131" y="103" width="28" height="29" rx="10" fill="#fce1d3"/>
                <path d="M83 121 Q95 127 107 121" fill="none" stroke="#341e3b" stroke-width="3.4" stroke-linecap="round"/>
                <path d="M133 121 Q145 127 157 121" fill="none" stroke="#341e3b" stroke-width="3.4" stroke-linecap="round"/>
              </g>

              <path d="M119 132 L121 135.5 L119 136.5" fill="none" stroke="#dfa692" stroke-width="1.8" stroke-linecap="round"/>

              <g class="iko-mouth" transform="translate(120, 150)">
                <path class="mouth-neutral" d="M-8 -1 Q0 5.5 8 -1" fill="none" stroke="#a65260" stroke-width="2.6" stroke-linecap="round"/>
                <path class="mouth-happy" d="M-11 -2 Q0 12 11 -2 Z" fill="#e86f86" stroke="#8a3848" stroke-width="1.8" opacity="0"/>
                <path class="mouth-thinking" d="M-5 1 Q0 -1 5 1.5" fill="none" stroke="#a65260" stroke-width="2.6" stroke-linecap="round" opacity="0"/>
                <ellipse class="mouth-talk" cx="0" cy="1.5" rx="6.5" ry="2.5" fill="#d95d77" stroke="#8a3848" stroke-width="1.6" opacity="0"/>
              </g>

              <path d="M62 116 C60 66 86 38 120 38 C154 38 180 66 178 116 L172 128 C166 106 160 88 152 80 L146 108 C140 94 134 80 126 76 L118 106 C110 88 104 78 96 78 L88 108 C82 94 78 86 74 82 L68 128 Z" fill="url(#hairGrad_${uid})"/>
              <path d="M90 66 Q116 58 148 68" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity="0.45"/>

              <path d="M72 88 C62 120 62 152 72 178 C77 166 79 144 77 118 Z" fill="url(#hairGrad_${uid})"/>
              <path d="M168 88 C178 120 178 152 168 178 C163 166 161 144 163 118 Z" fill="url(#hairGrad_${uid})"/>

              <g transform="translate(80, 82) rotate(-14)">
                <polygon points="0,-9 2.6,-2.6 9.5,-2.6 3.8,1.8 5.9,8.5 0,4.5 -5.9,8.5 -3.8,1.8 -9.5,-2.6 -2.6,-2.6" fill="#ffc46b" stroke="#ff9f43" stroke-width="1"/>
              </g>
            </g>

            <g class="iko-sparkle" opacity="0">
              <path d="M192 52 L195 62 L205 65 L195 68 L192 78 L189 68 L179 65 L189 62 Z" fill="#ffc46b"/>
              <path d="M44 68 L46 74 L52 76 L46 78 L44 84 L42 78 L36 76 L42 74 Z" fill="#ff98ae"/>
            </g>
            <g class="iko-think-dots" opacity="0">
              <circle cx="182" cy="68" r="4" fill="#a78bfa"/>
              <circle cx="195" cy="56" r="6" fill="#a78bfa"/>
              <circle cx="206" cy="40" r="8" fill="#c4b5f5"/>
            </g>
          </svg>
        `;
      }

      const avatarInstances = [];

      function mountAvatar(host, sizePx, options) {
        const opts = Object.assign({ showBadge: true, showBubble: true, interactive: true, uid: makeId() }, options || {});
        const wrap = document.createElement("div");
        wrap.className = "avatar-wrap" + (sizePx < 64 ? " small" : "");
        wrap.style.width = sizePx + "px";
        wrap.style.height = sizePx + "px";

        const halo = document.createElement("div");
        halo.className = "avatar-halo";

        const circle = document.createElement("div");
        circle.className = "avatar-circle";
        circle.setAttribute("role", "button");
        circle.setAttribute("aria-label", "Avatar animado de Iko");

        const inner = document.createElement("div");
        inner.className = "avatar-svg-inner";
        inner.innerHTML = createIkoSvg(opts.uid);
        circle.appendChild(inner);

        wrap.appendChild(halo);
        wrap.appendChild(circle);

        let badge = null;
        if (opts.showBadge) {
          badge = document.createElement("div");
          badge.className = "avatar-mood-badge";
          badge.textContent = "✨";
          wrap.appendChild(badge);
        }

        let bubble = null;
        if (opts.showBubble) {
          bubble = document.createElement("div");
          bubble.className = "reaction-bubble";
          wrap.appendChild(bubble);
        }

        if (opts.interactive) {
          circle.addEventListener("click", function () {
            onAvatarTapped();
          });
        }

        host.innerHTML = "";
        host.appendChild(wrap);

        const inst = { wrap: wrap, circle: circle, inner: inner, badge: badge, bubble: bubble, size: sizePx };
        avatarInstances.push(inst);
        return inst;
      }

      mountAvatar(el.welcomeAvatarHost, 208, { uid: "w" });
      mountAvatar(el.desktopAvatarHost, 198, { uid: "d" });
      const mobileAvatar = mountAvatar(el.mobileAvatarHost, 126, { uid: "m" });
      mountAvatar(el.floatingAvatarHost, 72, { showBadge: false, showBubble: false, interactive: false, uid: "f" });

      function applyAvatarVisuals() {
        const expr = state.expression;
        const moodEmoji = state.isSpeaking ? "🎙" :
                          state.isListening ? "👂" :
                          expr === "happy" ? "😄" :
                          expr === "thinking" ? "🤔" :
                          expr === "surprised" ? "👀" : "✨";

        avatarInstances.forEach(function (inst) {
          inst.wrap.classList.remove("neutral", "happy", "thinking", "surprised", "speaking", "listening");
          inst.wrap.classList.add(expr);
          if (state.isSpeaking) inst.wrap.classList.add("speaking");
          if (state.isListening) inst.wrap.classList.add("listening");
          if (inst.badge) inst.badge.textContent = moodEmoji;

          const svg = inst.inner;
          const openEyes = svg.querySelector(".iko-eyes-open");
          const happyEyes = svg.querySelector(".iko-eyes-happy");
          const mNeutral = svg.querySelector(".mouth-neutral");
          const mHappy = svg.querySelector(".mouth-happy");
          const mThink = svg.querySelector(".mouth-thinking");
          const mTalk = svg.querySelector(".mouth-talk");
          const browL = svg.querySelector(".brow-l");
          const browR = svg.querySelector(".brow-r");
          const sparkle = svg.querySelector(".iko-sparkle");
          const thinkDots = svg.querySelector(".iko-think-dots");
          const head = svg.querySelector(".iko-head");
          const pupils = svg.querySelectorAll(".pupil");

          const useHappyEyes = expr === "happy" && !state.isSpeaking;
          openEyes.style.opacity = useHappyEyes ? "0" : "1";
          happyEyes.style.opacity = useHappyEyes ? "1" : "0";

          if (state.isSpeaking) {
            mNeutral.style.opacity = "0";
            mHappy.style.opacity = "0";
            mThink.style.opacity = "0";
            mTalk.style.opacity = "1";
            mTalk.setAttribute("ry", (2.8 + state.mouthOpen * 6.8).toFixed(2));
            mTalk.setAttribute("rx", (5.5 + state.mouthOpen * 3.5).toFixed(2));
          } else {
            mTalk.style.opacity = "0";
            mNeutral.style.opacity = (expr === "neutral") ? "1" : "0";
            mHappy.style.opacity = (expr === "happy" || expr === "surprised") ? "1" : "0";
            mThink.style.opacity = (expr === "thinking") ? "1" : "0";
          }

          if (expr === "surprised") {
            browL.setAttribute("d", "M84 96 Q95 90 105 95");
            browR.setAttribute("d", "M135 95 Q145 90 156 96");
          } else if (expr === "thinking") {
            browL.setAttribute("d", "M84 103 Q95 101 105 103");
            browR.setAttribute("d", "M135 99 Q145 93 156 98");
          } else {
            browL.setAttribute("d", "M84 103 Q95 99 105 102");
            browR.setAttribute("d", "M135 102 Q145 99 156 103");
          }

          sparkle.style.opacity = (expr === "happy" || expr === "surprised") ? "0.95" : "0";
          thinkDots.style.opacity = (expr === "thinking") ? "0.92" : "0";

          const tilt = expr === "thinking" ? -3.2 : expr === "happy" ? 1.8 : expr === "surprised" ? -1 : 0;
          const headX = state.gazeX * 3.5;
          const headY = state.gazeY * 2.5;
          head.style.transformOrigin = "120px 140px";
          head.style.transform = `translate(${headX}px, ${headY}px) rotate(${tilt + state.gazeX * 2}deg)`;

          pupils.forEach(function (p) {
            p.style.transform = `translate(${(state.gazeX * 3).toFixed(1)}px, ${(state.gazeY * 2).toFixed(1)}px)`;
          });
        });

        el.floatingRing.classList.toggle("speaking", state.isSpeaking);
        updateStatusLabels();
      }

      function updateStatusLabels() {
        const label = state.isSpeaking ? "Iko está hablando…" :
                      state.isListening ? "Escuchándote…" :
                      state.isTyping ? "Iko está escribiendo…" :
                      "En línea · Lista para el chisme";
        const busy = state.isSpeaking || state.isListening || state.isTyping;
        el.statusText.textContent = label;
        el.statusText.classList.toggle("busy", busy);
        el.statusDot.classList.toggle("active", state.isSpeaking || state.isListening);
        el.sideMoodLabel.textContent = label;
        if (!state.isAvatarExpanded) {
          el.stageCaption.textContent = label;
        } else {
          el.stageCaption.textContent = state.isOverlayActive
            ? "Burbuja flotante activa · Arrástrala por la pantalla"
            : "Toca a Iko o habla por voz";
        }
      }

      function triggerNod() {
        avatarInstances.forEach(function (inst) {
          inst.inner.classList.remove("nodding");
          void inst.inner.offsetWidth;
          inst.inner.classList.add("nodding");
        });
      }

      function triggerBlink() {
        if (state.expression !== "happy" || state.isSpeaking) {
          avatarInstances.forEach(function (inst) {
            const blink = inst.inner.querySelector(".iko-eyes-blink");
            if (blink) blink.style.opacity = "1";
          });
          setTimeout(function () {
            avatarInstances.forEach(function (inst) {
              const blink = inst.inner.querySelector(".iko-eyes-blink");
              if (blink) blink.style.opacity = "0";
            });
          }, 130);
        }
        const nextDelay = 2800 + Math.random() * 2600;
        state.blinkTimers.push(setTimeout(triggerBlink, nextDelay));
      }
      setTimeout(triggerBlink, 2400);

      document.addEventListener("pointermove", function (e) {
        const nx = (e.clientX / window.innerWidth) * 2 - 1;
        const ny = (e.clientY / window.innerHeight) * 2 - 1;
        state.gazeX = Math.max(-1, Math.min(1, nx));
        state.gazeY = Math.max(-1, Math.min(1, ny));
        applyAvatarVisuals();
      });

      function onAvatarTapped() {
        let idx = Math.floor(Math.random() * TAP_REACTIONS.length);
        if (idx === state.lastTapIdx) idx = (idx + 1) % TAP_REACTIONS.length;
        state.lastTapIdx = idx;
        const reaction = TAP_REACTIONS[idx];

        state.expression = reaction.expr;
        applyAvatarVisuals();

        avatarInstances.forEach(function (inst) {
          inst.circle.classList.remove("bouncing");
          void inst.circle.offsetWidth;
          inst.circle.classList.add("bouncing");
          if (inst.bubble) {
            inst.bubble.textContent = reaction.text;
            inst.bubble.classList.add("visible");
          }
        });

        clearTimeout(state.reactionTimer);
        state.reactionTimer = setTimeout(function () {
          avatarInstances.forEach(function (inst) {
            if (inst.bubble) inst.bubble.classList.remove("visible");
          });
        }, 3400);

        clearTimeout(state.exprResetTimer);
        state.exprResetTimer = setTimeout(function () {
          if (!state.isTyping && !state.isSpeaking && !state.isListening) {
            state.expression = "neutral";
            applyAvatarVisuals();
          }
        }, 4200);
      }

      function detectExpression(text, isUserPrompt) {
        const lower = text.toLowerCase();
        const thinkWords = ["no sé", "no estoy segura", "déjame pensar", "mmm", "hmm", "buena pregunta", "curioso", "depende", "podría ser", "ni idea", "🤔"];
        const surpriseWords = ["plot twist", "no puede ser", "espera qué", "qué locura", "increíble", "brutal", "épico", "wow", "spoiler", "anime", "película", "peli", "serie", "videojuego", "juego", "manga", "marvel", "ghibli", "netflix", "estreno", "chisme", "👀", "🤯", "😮", "multiverso", "teoría"];
        const happyWords = ["jaja", "jeje", "chiste", "broma", "gracia", "genial", "me encanta", "buenísim", "adoro", "feliz", "divertid", "risa", "temazo", "joya", "😄", "😂", "😊", "✨", "🎉", "¡hey!", "hola"];

        if (thinkWords.some(function (w) { return lower.includes(w); })) return "thinking";
        const sScore = surpriseWords.filter(function (w) { return lower.includes(w); }).length + ((text.includes("!?") || text.includes("?!")) ? 2 : 0);
        const hScore = happyWords.filter(function (w) { return lower.includes(w); }).length;

        if (isUserPrompt && (lower.includes("?") || lower.includes("por qué") || lower.includes("cómo")) && sScore === 0) return "thinking";
        if (sScore >= 2 || (sScore > hScore && sScore >= 1)) return "surprised";
        if (hScore >= 1) return "happy";
        if ((text.match(/!/g) || []).length >= 2) return "surprised";
        return "neutral";
      }

      function showToast(msg) {
        el.toast.textContent = msg;
        el.toast.classList.add("visible");
        clearTimeout(showToast._t);
        showToast._t = setTimeout(function () {
          el.toast.classList.remove("visible");
        }, 3200);
      }

      function renderMessages() {
        const container = el.messagesContainer;
        container.innerHTML = "";

        state.messages.forEach(function (msg) {
          const row = document.createElement("div");
          row.className = "msg-row " + (msg.isFromUser ? "user" : "iko");

          if (!msg.isFromUser) {
            const mini = document.createElement("div");
            mini.className = "mini-avatar";
            mini.textContent = msg.expression === "happy" ? "😄" :
                               msg.expression === "thinking" ? "🤔" :
                               msg.expression === "surprised" ? "👀" : "✨";
            row.appendChild(mini);
          }

          const bubble = document.createElement("div");
          bubble.className = "bubble " + (msg.isFromUser ? "user" : (msg.isError ? "error" : "iko"));

          if (msg.isVoice) {
            const tag = document.createElement("div");
            tag.className = "bubble-tag";
            tag.textContent = msg.isFromUser ? "🎤 Voz" : "🎙 Iko · Voz";
            bubble.appendChild(tag);
          } else if (msg.isError) {
            const tag = document.createElement("div");
            tag.className = "bubble-tag";
            tag.textContent = "📡 Atención";
            bubble.appendChild(tag);
          }

          const body = document.createElement("div");
          body.textContent = msg.text;
          bubble.appendChild(body);

          if (msg.isError && state.lastFailedPrompt) {
            const retry = document.createElement("button");
            retry.className = "retry-btn";
            retry.textContent = "↻ Reintentar";
            retry.addEventListener("click", function () {
              const prompt = state.lastFailedPrompt;
              state.messages = state.messages.filter(function (m) { return m.id !== msg.id; });
              state.lastFailedPrompt = null;
              sendMessage(prompt);
            });
            bubble.appendChild(retry);
          }

          row.appendChild(bubble);
          container.appendChild(row);
        });

        if (state.messages.length === 1 && !state.isTyping) {
          const chips = document.createElement("div");
          chips.className = "starter-chips";
          STARTER_PROMPTS.forEach(function (prompt) {
            const btn = document.createElement("button");
            btn.className = "starter-chip";
            btn.textContent = prompt;
            btn.addEventListener("click", function () {
              sendMessage(prompt);
            });
            chips.appendChild(btn);
          });
          container.appendChild(chips);
        }

        if (state.isTyping) {
          const row = document.createElement("div");
          row.className = "msg-row iko";
          const mini = document.createElement("div");
          mini.className = "mini-avatar";
          mini.textContent = "🤔";
          row.appendChild(mini);

          const bubble = document.createElement("div");
          bubble.className = "bubble iko";
          bubble.innerHTML = 'Iko está escribiendo… <span class="typing-dots"><span></span><span></span><span></span></span>';
          row.appendChild(bubble);
          container.appendChild(row);
        }

        container.scrollTop = container.scrollHeight;
      }

      function enterChat() {
        state.screen = "chat";
        el.welcomeScreen.classList.add("hidden");
        el.chatScreen.classList.remove("hidden");
        triggerNod();
        applyAvatarVisuals();
        renderMessages();
        el.chatInput.focus();
      }

      function autoResizeInput() {
        el.chatInput.style.height = "auto";
        el.chatInput.style.height = Math.min(el.chatInput.scrollHeight, 120) + "px";
        el.btnSend.disabled = state.isTyping || el.chatInput.value.trim().length === 0;
      }

      async function callGeminiApi(historyMessages, userPrompt) {
        const key = (state.apiKey || "").trim();
        if (!key) {
          throw new Error("NEED_KEY");
        }

        const contents = [];
        const valid = historyMessages.filter(function (m) {
          return !m.isError && m.text.trim().length > 0;
        });

        for (let i = 0; i < valid.length; i++) {
          const m = valid[i];
          const role = m.isFromUser ? "user" : "model";
          if (contents.length === 0 && role === "model") {
            contents.push({ role: "user", parts: [{ text: "Hola Iko" }] });
          }
          if (contents.length > 0 && contents[contents.length - 1].role === role) {
            contents[contents.length - 1].parts[0].text += "\n" + m.text;
          } else {
            contents.push({ role: role, parts: [{ text: m.text }] });
          }
        }
        contents.push({ role: "user", parts: [{ text: userPrompt }] });

        const models = [
          { name: "gemini-4-hydrogen", thinkingLevel: "LOW" },
          { name: "gemini-3.5-flash-lite", thinkingLevel: "MINIMAL" }
        ];

        let lastErr = "";
        for (let i = 0; i < models.length; i++) {
          const model = models[i];
          const url = "https://generativelanguage.googleapis.com/v1beta/models/" + model.name + ":generateContent";
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": key
            },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
              contents: contents,
              generationConfig: {
                temperature: 0.85,
                thinkingConfig: { thinkingLevel: model.thinkingLevel }
              }
            })
          });

          if (res.ok) {
            const data = await res.json();
            const candidate = data && data.candidates && data.candidates[0];
            const parts = candidate && candidate.content && candidate.content.parts;
            const text = parts ? parts.map(function (p) { return p.text || ""; }).join("").trim() : "";
            if (!text) throw new Error("EMPTY");
            return text;
          }

          let detail = "";
          try {
            const errJson = await res.json();
            detail = (errJson && errJson.error && errJson.error.message) || "";
          } catch (e) {}
          lastErr = "HTTP " + res.status + " (" + model.name + "): " + (detail || "sin detalle");

          if (res.status !== 404 && res.status !== 429 && res.status !== 503) {
            throw new Error(lastErr);
          }
        }

        throw new Error(lastErr || "No se pudo conectar con Gemini.");
      }

      async function sendMessage(overrideText, fromVoice) {
        const text = (typeof overrideText === "string" ? overrideText : el.chatInput.value).trim();
        if (!text || state.isTyping) return;

        if (typeof overrideText !== "string") {
          el.chatInput.value = "";
          autoResizeInput();
        }

        const historySnapshot = state.messages.slice();
        state.messages.push({
          id: makeId(),
          text: text,
          isFromUser: true,
          expression: "neutral",
          isError: false,
          isVoice: !!fromVoice
        });

        state.lastFailedPrompt = null;
        state.isTyping = true;
        state.expression = "thinking";
        triggerNod();
        applyAvatarVisuals();
        renderMessages();
        el.btnSend.disabled = true;

        try {
          const reply = await callGeminiApi(historySnapshot, text);
          const detected = detectExpression(reply, false);
          state.isTyping = false;
          state.expression = detected;
          state.messages.push({
            id: makeId(),
            text: reply,
            isFromUser: false,
            expression: detected,
            isError: false,
            isVoice: !!fromVoice
          });
          applyAvatarVisuals();
          renderMessages();

          if (fromVoice) {
            speakText(reply);
          }
        } catch (err) {
          state.isTyping = false;
          state.expression = "thinking";
          state.lastFailedPrompt = text;
          let msg = "Parece que perdimos conexión por un momento 😅 Revisa tu internet y volvemos a charlar.";
          if (err && err.message === "NEED_KEY") {
            msg = "Para responder en vivo necesito tu API key de Google AI Studio. Abre ⚙️ Ajustes arriba a la derecha, pégala (sin espacios) y ¡arrancamos! ✨";
          } else if (err && err.message === "EMPTY") {
            msg = "Mmm, me quedé en blanco un segundo como protagonista de anime sin guion. ¿Me lo repites?";
          } else if (err && err.message) {
            msg = "Ups, hubo un problema al hablar con Gemini:\n" + err.message;
          }
          state.messages.push({
            id: makeId(),
            text: msg,
            isFromUser: false,
            expression: "thinking",
            isError: true,
            isVoice: false
          });
          applyAvatarVisuals();
          renderMessages();
        } finally {
          autoResizeInput();
        }
      }

      /* ================= VOICE (Web Speech API + Lip-Sync) ================= */
      function setEqLevel(level) {
        const factors = [0.5, 0.9, 1.0, 0.72, 0.45];
        const spans = el.eqBars.querySelectorAll("span");
        spans.forEach(function (s, i) {
          const h = Math.max(6, Math.min(26, 6 + level * 20 * factors[i]));
          s.style.height = h + "px";
        });
      }

      function speakText(text) {
        if (!("speechSynthesis" in window)) return;
        window.speechSynthesis.cancel();
        const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim();
        if (!clean) return;

        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = "es-ES";
        utter.rate = 1.05;
        utter.pitch = 1.12;

        const voices = window.speechSynthesis.getVoices();
        const esVoice = voices.find(function (v) { return v.lang.toLowerCase().startsWith("es"); });
        if (esVoice) utter.voice = esVoice;

        utter.onstart = function () {
          state.isSpeaking = true;
          el.voiceBar.classList.add("visible", "speaking");
          el.voiceTitle.textContent = "Iko está hablando…";
          el.voiceHint.textContent = clean.slice(0, 72);
          clearInterval(state.mouthTimer);
          state.mouthTimer = setInterval(function () {
            state.mouthOpen = 0.25 + Math.random() * 0.75;
            setEqLevel(state.mouthOpen);
            applyAvatarVisuals();
          }, 95);
          applyAvatarVisuals();
        };

        const endSpeak = function () {
          clearInterval(state.mouthTimer);
          state.isSpeaking = false;
          state.mouthOpen = 0;
          setEqLevel(0);
          el.voiceBar.classList.remove("speaking");
          if (!state.isListening) {
            el.voiceBar.classList.remove("visible");
          } else {
            el.voiceTitle.textContent = "Escuchándote…";
            el.voiceHint.textContent = "Habla natural, te escucho";
          }
          applyAvatarVisuals();
        };

        utter.onend = endSpeak;
        utter.onerror = endSpeak;
        window.speechSynthesis.speak(utter);
      }

      function startVoice() {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) {
          showToast("Tu navegador no soporta reconocimiento de voz. Prueba en Chrome o Edge.");
          return;
        }
        if (state.isListening) {
          stopVoice();
          return;
        }

        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        const rec = new SR();
        rec.lang = "es-ES";
        rec.interimResults = true;
        rec.continuous = false;

        rec.onstart = function () {
          state.isListening = true;
          el.btnMic.classList.add("active");
          el.voiceBar.classList.add("visible");
          el.voiceBar.classList.remove("speaking");
          el.voiceTitle.textContent = "Escuchándote…";
          el.voiceHint.textContent = "Habla natural, te escucho";
          triggerNod();
          applyAvatarVisuals();
        };

        rec.onresult = function (event) {
          let interim = "";
          let finalText = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalText += t;
            else interim += t;
          }
          el.voiceHint.textContent = interim || finalText || "Escuchando…";
          setEqLevel(0.35 + Math.random() * 0.55);
          if (finalText.trim()) {
            sendMessage(finalText.trim(), true);
          }
        };

        rec.onerror = function (event) {
          if (event.error !== "aborted") {
            showToast("No pude escuchar bien (" + event.error + "). Intenta de nuevo.");
          }
        };

        rec.onend = function () {
          state.isListening = false;
          el.btnMic.classList.remove("active");
          setEqLevel(0);
          if (!state.isSpeaking) {
            el.voiceBar.classList.remove("visible");
          }
          applyAvatarVisuals();
        };

        state.recognition = rec;
        try {
          rec.start();
        } catch (e) {
          showToast("No se pudo iniciar el micrófono.");
        }
      }

      function stopVoice() {
        if (state.recognition) {
          try { state.recognition.stop(); } catch (e) {}
          state.recognition = null;
        }
        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
        clearInterval(state.mouthTimer);
        state.isListening = false;
        state.isSpeaking = false;
        state.mouthOpen = 0;
        el.btnMic.classList.remove("active");
        el.voiceBar.classList.remove("visible", "speaking");
        setEqLevel(0);
        applyAvatarVisuals();
      }

      /* ================= DRAGGABLE FLOATING BUBBLE ================= */
      function setOverlayActive(active) {
        state.isOverlayActive = active;
        el.floatingOverlay.classList.toggle("visible", active);
        el.btnToggleOverlay.classList.toggle("active", active);
        el.settingsOverlayToggle.classList.toggle("on", active);
        updateStatusLabels();
      }

      let dragState = null;
      el.floatingRing.addEventListener("pointerdown", function (e) {
        const rect = el.floatingOverlay.getBoundingClientRect();
        dragState = {
          startX: e.clientX,
          startY: e.clientY,
          origLeft: rect.left,
          origTop: rect.top,
          moved: false
        };
        el.floatingRing.setPointerCapture(e.pointerId);
      });

      el.floatingRing.addEventListener("pointermove", function (e) {
        if (!dragState) return;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        if (Math.abs(dx) > 6 || Math.abs(dy) > 6) dragState.moved = true;
        if (dragState.moved) {
          const maxL = window.innerWidth - 88;
          const maxT = window.innerHeight - 96;
          const nextL = Math.max(8, Math.min(maxL, dragState.origLeft + dx));
          const nextT = Math.max(8, Math.min(maxT, dragState.origTop + dy));
          el.floatingOverlay.style.left = nextL + "px";
          el.floatingOverlay.style.top = nextT + "px";
          el.floatingOverlay.style.right = "auto";
        }
      });

      el.floatingRing.addEventListener("pointerup", function () {
        if (!dragState) return;
        const wasMoved = dragState.moved;
        dragState = null;
        if (!wasMoved) {
          const r = TAP_REACTIONS[Math.floor(Math.random() * TAP_REACTIONS.length)];
          state.expression = r.expr;
          applyAvatarVisuals();
          el.floatingText.textContent = r.text;
          el.floatingCard.classList.add("visible");
          clearTimeout(state.floatingHideTimer);
          state.floatingHideTimer = setTimeout(function () {
            el.floatingCard.classList.remove("visible");
          }, 4200);
        }
      });

      /* ================= STARLIGHT CANVAS ================= */
      const ctx = el.starCanvas.getContext("2d");
      const stars = Array.from({ length: 16 }, function (_, i) {
        return {
          x: Math.random(),
          y: Math.random(),
          r: 1.8 + Math.random() * 2.2,
          phase: i * 0.9,
          color: i % 3 === 0 ? "#ffc46b" : (i % 3 === 1 ? "#a78bfa" : "#ff6b8b")
        };
      });

      function resizeStars() {
        el.starCanvas.width = window.innerWidth;
        el.starCanvas.height = window.innerHeight;
      }
      resizeStars();
      window.addEventListener("resize", resizeStars);

      function drawStars(ts) {
        if (state.screen === "welcome") {
          const w = el.starCanvas.width;
          const h = el.starCanvas.height;
          ctx.clearRect(0, 0, w, h);
          const t = ts / 1300;
          stars.forEach(function (s) {
            const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t + s.phase));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x * w, s.y * h + Math.sin(t + s.phase) * 6, s.r, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.globalAlpha = 1;
        }
        requestAnimationFrame(drawStars);
      }
      requestAnimationFrame(drawStars);

      /* ================= EVENTS ================= */
      el.btnStartChat.addEventListener("click", enterChat);
      el.btnStartVoiceWelcome.addEventListener("click", function () {
        enterChat();
        startVoice();
      });

      el.chatInput.addEventListener("input", autoResizeInput);
      el.chatInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          sendMessage();
        }
      });

      el.btnSend.addEventListener("click", function () { sendMessage(); });
      el.btnMic.addEventListener("click", startVoice);
      el.btnStopVoice.addEventListener("click", stopVoice);

      el.btnToggleStage.addEventListener("click", function () {
        state.isAvatarExpanded = !state.isAvatarExpanded;
        el.stageCard.classList.toggle("collapsed", !state.isAvatarExpanded);
        el.mobileAvatarHost.innerHTML = "";
        const idx = avatarInstances.indexOf(mobileAvatar);
        if (idx >= 0) avatarInstances.splice(idx, 1);
        const nextSize = state.isAvatarExpanded ? 126 : 46;
        const fresh = mountAvatar(el.mobileAvatarHost, nextSize, {
          showBadge: state.isAvatarExpanded,
          showBubble: state.isAvatarExpanded,
          uid: "m"
        });
        Object.assign(mobileAvatar, fresh);
        applyAvatarVisuals();
      });

      el.btnToggleOverlay.addEventListener("click", function () {
        setOverlayActive(!state.isOverlayActive);
      });

      el.floatingOpenChat.addEventListener("click", function () {
        enterChat();
        el.floatingCard.classList.remove("visible");
      });

      el.floatingClose.addEventListener("click", function () {
        el.floatingCard.classList.remove("visible");
        setOverlayActive(false);
      });

      el.btnOpenSettings.addEventListener("click", function () {
        el.apiKeyInput.value = state.apiKey;
        el.settingsOverlayToggle.classList.toggle("on", state.isOverlayActive);
        el.settingsModal.classList.add("visible");
      });

      el.settingsOverlayToggle.addEventListener("click", function () {
        setOverlayActive(!state.isOverlayActive);
      });

      el.btnCloseSettings.addEventListener("click", function () {
        el.settingsModal.classList.remove("visible");
      });

      el.btnSaveSettings.addEventListener("click", function () {
        state.apiKey = el.apiKeyInput.value.trim();
        if (state.apiKey) {
          localStorage.setItem(STORAGE_KEY, state.apiKey);
          showToast("API key guardada en tu navegador ✨");
        } else {
          localStorage.removeItem(STORAGE_KEY);
          showToast("API key eliminada.");
        }
        el.settingsModal.classList.remove("visible");
      });

      el.btnClearChat.addEventListener("click", function () {
        el.clearModal.classList.add("visible");
      });

      el.btnCancelClear.addEventListener("click", function () {
        el.clearModal.classList.remove("visible");
      });

      el.btnConfirmClear.addEventListener("click", function () {
        state.messages = [
          {
            id: makeId(),
            text: INITIAL_GREETING,
            isFromUser: false,
            expression: "happy",
            isError: false,
            isVoice: false
          }
        ];
        state.lastFailedPrompt = null;
        state.isTyping = false;
        state.expression = "happy";
        el.clearModal.classList.remove("visible");
        applyAvatarVisuals();
        renderMessages();
      });

      el.settingsModal.addEventListener("click", function (e) {
        if (e.target === el.settingsModal) el.settingsModal.classList.remove("visible");
      });
      el.clearModal.addEventListener("click", function (e) {
        if (e.target === el.clearModal) el.clearModal.classList.remove("visible");
      });

      applyAvatarVisuals();
      renderMessages();
    })();
