const MASTER_ADMIN_CEDULA_DIGITS = '12345678';
    const MASTER_ADMIN_CLAVE = '123456';
    const DEFAULT_DESIGNER_CEDULA_DIGITS = '99999999';
    const DEFAULT_DESIGNER_CLAVE = '123456';

    const STORAGE_KEY_USERS = 'pc_zamora_users_v1';
    const STORAGE_KEY_CONFIG = 'pc_zamora_site_config_v1';
    const STORAGE_KEY_DAILY_LOG = 'pc_zamora_daily_log_v1';
    const STORAGE_KEY_UNITS = 'zamora_pc_units_v1';

    const DEFAULT_ADMIN_OFFICIAL = {
      fullName: 'Francisco Pérez',
      cedulaDigits: MASTER_ADMIN_CEDULA_DIGITS,
      cedulaFormatted: 'V-12.345.678',
      role: 'Administrador'
    };

    const DEFAULT_SITE_CONFIG = {
      institutionTitle: 'PROTECCIÓN CIVIL DE ZAMORA',
      subtitleHeading: 'Control de Vehículos',
      leftLogoSlogan: 'Alcaldía De Zamora - ¡Guatire un estilo de vida!',
      footerSignature: 'Realizado por el Departamento de Tecnología y Sistema Municipio Zamora – JPRE',
      bgDark: '#042454',
      bgBright: '#0D63D6',
      noticeTitle: 'Jornada de Mantenimiento Preventivo y Despliegue Operativo',
      noticeBody: 'Se recuerda al personal operativo de Guardia y Control de Ambulancias registrar la entrega y recepción de unidades al inicio y cierre de cada turno.',
      operationalModules: 'Control de Ambulancias, Despacho de Guardias, Inventario Médico, Reporte de Novedades',
      logoLeftSrc: 'img/logo-alcaldia.png',
      logoRightSrc: 'img/logo-pc.jpeg'
    };

    const DEFAULT_SEED_USERS = {
      '12345678': {
        cedulaDigits: MASTER_ADMIN_CEDULA_DIGITS,
        cedulaFormatted: 'V-12.345.678',
        fullName: 'Francisco Pérez',
        gmail: 'admin.zamora@gmail.com',
        parroquia: 'Guatire (Sede Central)',
        clave: MASTER_ADMIN_CLAVE,
        role: 'Administrador',
        group: 'A'
      },
      '99999999': {
        cedulaDigits: DEFAULT_DESIGNER_CEDULA_DIGITS,
        cedulaFormatted: 'V-99.999.999',
        fullName: 'Diseñador Web PC Zamora',
        gmail: 'disenador.zamora@gmail.com',
        parroquia: 'Guatire (Diseño y Medios)',
        clave: DEFAULT_DESIGNER_CLAVE,
        role: 'Diseñador',
        group: 'A'
      },
      '20456789': {
        cedulaDigits: '20456789',
        cedulaFormatted: 'V-20.456.789',
        fullName: 'Carlos Eduardo Mendoza',
        gmail: 'carlos.mendoza@gmail.com',
        parroquia: 'Guatire',
        clave: '1234',
        role: 'Usuario',
        group: 'B'
      }
    };

    const DEFAULT_SEED_UNITS = [
      { id: 'u1', code: 'A-85', marca: 'Ambulancia Super Duty', placas: 'A85PCZ' },
      { id: 'u2', code: 'A-86', marca: 'Ambulancia Ford F-350', placas: 'A86PCZ' },
      { id: 'u3', code: 'R-01', marca: 'Unidad de Rescate Toyota Hilux', placas: 'R01PCZ' }
    ];

    let activeSessionUser = null;
    let recoveryVerifiedDigits = null;

    function getUnitsDB() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_UNITS);
        if (!raw) {
          localStorage.setItem(STORAGE_KEY_UNITS, JSON.stringify(DEFAULT_SEED_UNITS));
          return [...DEFAULT_SEED_UNITS];
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {}
      localStorage.setItem(STORAGE_KEY_UNITS, JSON.stringify(DEFAULT_SEED_UNITS));
      return [...DEFAULT_SEED_UNITS];
    }

    function saveUnitsDB(list) {
      localStorage.setItem(STORAGE_KEY_UNITS, JSON.stringify(list));
    }

    let unitsDB = getUnitsDB();

    function normalizeUnitCode(code) {
      return String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    }

    function renderUnitsDatalist() {
      const dl = document.getElementById('unidades-codigo-datalist');
      if (dl) {
        dl.innerHTML = unitsDB
          .map(u => `<option value="${u.code}">${u.marca}${u.placas ? ' - ' + u.placas : ''}</option>`)
          .join('');
      }
      const badge = document.getElementById('badge-units-count');
      if (badge) badge.textContent = unitsDB.length;
    }

    function onUnitCodeInput() {
      const codeInput = document.getElementById('vehiculo_codigo');
      const marcaInput = document.getElementById('vehiculo_marca');
      const placasInput = document.getElementById('vehiculo_placas');
      const badge = document.getElementById('unit_match_badge');
      const badgeText = document.getElementById('unit_match_text');

      if (!codeInput) return;
      const typedNorm = normalizeUnitCode(codeInput.value);

      if (!typedNorm) {
        if (badge) badge.classList.add('hidden');
        return;
      }

      const match = unitsDB.find(u => normalizeUnitCode(u.code) === typedNorm);
      if (match) {
        marcaInput.value = match.marca;
        if (match.placas) placasInput.value = match.placas;
        if (badge && badgeText) {
          badgeText.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-600"></i> <span>Código <strong>${match.code}</strong>: ${match.marca}${match.placas ? ' (' + match.placas + ')' : ''}</span>`;
          badge.classList.remove('hidden');
        }
      } else {
        if (badge) badge.classList.add('hidden');
      }
    }

    function openUnitsModal() {
      document.getElementById('units-modal').classList.remove('hidden');
      renderUnitsList();
    }

    function closeUnitsModal() {
      document.getElementById('units-modal').classList.add('hidden');
    }

    function handleSaveUnit(e) {
      e.preventDefault();
      const editId = document.getElementById('unit_edit_id').value;
      const code = document.getElementById('unit_code').value.trim().toUpperCase();
      const marca = document.getElementById('unit_marca').value.trim();
      const placas = document.getElementById('unit_placas').value.trim().toUpperCase();

      if (!code || !marca) return;

      if (editId) {
        const idx = unitsDB.findIndex(u => u.id === editId);
        if (idx !== -1) unitsDB[idx] = { id: editId, code, marca, placas };
      } else {
        const existingIdx = unitsDB.findIndex(u => normalizeUnitCode(u.code) === normalizeUnitCode(code));
        if (existingIdx !== -1) {
          unitsDB[existingIdx] = { ...unitsDB[existingIdx], code, marca, placas };
        } else {
          unitsDB.push({ id: 'u_' + Date.now(), code, marca, placas });
        }
      }

      saveUnitsDB(unitsDB);
      resetUnitForm();
      renderUnitsList();
      renderUnitsDatalist();
      onUnitCodeInput();
      showToast(`Unidad ${code} (${marca}) guardada`, 'success');
    }

    function resetUnitForm() {
      document.getElementById('unit-form').reset();
      document.getElementById('unit_edit_id').value = '';
      document.getElementById('unit-form-title').innerHTML = '<i class="fa-solid fa-plus-circle"></i> Registrar / Editar Unidad';
      document.getElementById('unit-cancel-edit').classList.add('hidden');
    }

    function editUnit(id) {
      const u = unitsDB.find(x => x.id === id);
      if (!u) return;
      document.getElementById('unit_edit_id').value = u.id;
      document.getElementById('unit_code').value = u.code;
      document.getElementById('unit_marca').value = u.marca;
      document.getElementById('unit_placas').value = u.placas || '';
      document.getElementById('unit-form-title').innerHTML = `<i class="fa-solid fa-pen"></i> Editando Unidad ${u.code}`;
      document.getElementById('unit-cancel-edit').classList.remove('hidden');
    }

    function deleteUnit(id) {
      unitsDB = unitsDB.filter(u => u.id !== id);
      saveUnitsDB(unitsDB);
      renderUnitsList();
      renderUnitsDatalist();
      onUnitCodeInput();
    }

    function selectUnitForForm(code) {
      document.getElementById('vehiculo_codigo').value = code;
      onUnitCodeInput();
      closeUnitsModal();
    }

    function renderUnitsList() {
      const container = document.getElementById('units-list');
      const q = (document.getElementById('units-search').value || '').toLowerCase();
      const filtered = unitsDB.filter(u =>
        u.code.toLowerCase().includes(q) ||
        u.marca.toLowerCase().includes(q) ||
        (u.placas || '').toLowerCase().includes(q)
      );

      if (!filtered.length) {
        container.innerHTML = `<p class="text-center text-xs text-slate-400 py-4">No hay unidades registradas con ese criterio.</p>`;
        return;
      }

      container.innerHTML = filtered.map(u => `
        <div class="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-md bg-zamora-blue text-white font-extrabold">${u.code}</span>
              <span class="font-bold text-slate-900 truncate">${u.marca}</span>
            </div>
            <p class="text-slate-500 mt-0.5">Placas: <strong>${u.placas || 'Sin placa'}</strong></p>
          </div>
          <div class="flex gap-1.5 shrink-0">
            <button type="button" onclick="selectUnitForForm('${u.code}')" class="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-600 text-emerald-800 hover:text-white rounded-lg font-bold cursor-pointer">Usar</button>
            <button type="button" onclick="editUnit('${u.id}')" class="px-2.5 py-1 bg-blue-100 hover:bg-zamora-blue text-zamora-blue hover:text-white rounded-lg font-bold cursor-pointer">Editar</button>
            <button type="button" onclick="deleteUnit('${u.id}')" class="px-2.5 py-1 bg-red-100 hover:bg-red-600 text-red-600 hover:text-white rounded-lg font-bold cursor-pointer">Eliminar</button>
          </div>
        </div>
      `).join('');
    }

    function speakWelcome() {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance('Bienvenido');
        utterance.lang = 'es-ES';
        utterance.rate = 1;
        window.speechSynthesis.speak(utterance);
      }
    }

    function logDailyAccess(userObj) {
      const todayStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
      let logs = [];
      try {
        logs = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY_LOG) || '[]');
        if (!Array.isArray(logs)) logs = [];
      } catch (e) { logs = []; }

      logs = logs.filter(item => item.date === todayStr);
      logs.unshift({
        date: todayStr,
        time: timeStr,
        name: userObj.fullName || DEFAULT_ADMIN_OFFICIAL.fullName,
        cedula: userObj.cedulaFormatted || userObj.cedulaDigits || '',
        role: userObj.role || 'Usuario'
      });

      localStorage.setItem(STORAGE_KEY_DAILY_LOG, JSON.stringify(logs));
    }

    function updateSessionHeaderBadge(userObj) {
      const source = userObj || DEFAULT_ADMIN_OFFICIAL;
      const headerName = document.getElementById('veh-active-user-name');
      const headerRole = document.getElementById('veh-active-user-role');
      if (headerName) headerName.textContent = source.fullName || DEFAULT_ADMIN_OFFICIAL.fullName;
      if (headerRole) headerRole.textContent = `Rol: ${source.role || DEFAULT_ADMIN_OFFICIAL.role}`;
    }

    function renderTodayActivityTable() {
      const todayStr = new Date().toISOString().split('T')[0];
      let logs = [];
      try {
        logs = JSON.parse(localStorage.getItem(STORAGE_KEY_DAILY_LOG) || '[]');
      } catch (e) { logs = []; }

      const todayLogs = logs.filter(item => item.date === todayStr);
      document.getElementById('todayActivityCount').textContent = todayLogs.length;
      document.getElementById('todayActivityDateLabel').textContent = `Fecha: ${todayStr}`;

      const tbody = document.getElementById('todayActivityTableBody');
      if (!todayLogs.length) {
        tbody.innerHTML = `<tr><td colspan="3" class="py-6 text-center text-slate-500 font-medium">Nadie ha ingresado hoy todavía.</td></tr>`;
        return;
      }

      tbody.innerHTML = todayLogs.map(item => {
        let badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Usuario</span>';
        if (item.role === 'Administrador') {
          badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#0D63D6] text-white">Administrador</span>';
        } else if (item.role === 'Diseñador') {
          badge = '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white">Diseñador</span>';
        }
        return `
          <tr class="hover:bg-blue-50/50">
            <td class="py-2.5 px-2 font-mono font-bold text-slate-700 whitespace-nowrap">${item.time}</td>
            <td class="py-2.5 px-2">
              <p class="font-bold text-slate-900">${item.name}</p>
              <p class="text-xs text-slate-500">${item.cedula}</p>
            </td>
            <td class="py-2.5 px-2 whitespace-nowrap">${badge}</td>
          </tr>
        `;
      }).join('');
    }

    function clearTodayActivityLog() {
      localStorage.removeItem(STORAGE_KEY_DAILY_LOG);
      renderTodayActivityTable();
      showAdminNotice('Registro de actividad del día limpiado.');
    }

    function getUsersMap() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_USERS);
        if (!raw) {
          localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(DEFAULT_SEED_USERS));
          return { ...DEFAULT_SEED_USERS };
        }
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          let modified = false;
          if (!parsed[MASTER_ADMIN_CEDULA_DIGITS]) {
            parsed[MASTER_ADMIN_CEDULA_DIGITS] = { ...DEFAULT_SEED_USERS[MASTER_ADMIN_CEDULA_DIGITS] };
            modified = true;
          }
          if (!parsed[DEFAULT_DESIGNER_CEDULA_DIGITS]) {
            parsed[DEFAULT_DESIGNER_CEDULA_DIGITS] = { ...DEFAULT_SEED_USERS[DEFAULT_DESIGNER_CEDULA_DIGITS] };
            modified = true;
          }
          if (modified) localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(parsed));
          return parsed;
        }
      } catch (e) {}
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(DEFAULT_SEED_USERS));
      return { ...DEFAULT_SEED_USERS };
    }

    function saveUsersMap(usersMap) {
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(usersMap));
    }

    function getSiteConfig() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
        if (!raw) {
          localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(DEFAULT_SITE_CONFIG));
          return { ...DEFAULT_SITE_CONFIG };
        }
        return { ...DEFAULT_SITE_CONFIG, ...JSON.parse(raw) };
      } catch (e) {
        return { ...DEFAULT_SITE_CONFIG };
      }
    }

    function saveSiteConfig(cfg) {
      try {
        localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(cfg));
        return true;
      } catch (e) {
        showAdminNotice('La imagen supera el límite de almacenamiento del navegador (localStorage). Prueba con una imagen más ligera o una URL.', true);
        return false;
      }
    }

    function extractCedulaDigits(raw) {
      return String(raw || '').replace(/\D/g, '');
    }

    function formatDigitsAsCedula(digits) {
      if (!digits) return '';
      return 'V-' + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }

    function formatVenezuelanCedula(inputEl) {
      const digits = extractCedulaDigits(inputEl.value).slice(0, 9);
      inputEl.value = digits ? formatDigitsAsCedula(digits) : '';
    }

    function togglePasswordVisibility(inputId, iconId) {
      const input = document.getElementById(inputId);
      const icon = document.getElementById(iconId);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />`;
      } else {
        input.type = 'password';
        icon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />`;
      }
    }

    function handlePortalLogoError(imgEl, labelText) {
      if (!imgEl || imgEl.dataset.fallbackApplied === '1') return;
      imgEl.dataset.fallbackApplied = '1';
      imgEl.style.display = 'none';
      const parent = imgEl.parentElement;
      if (parent && !parent.querySelector('.logo-fallback-badge')) {
        const span = document.createElement('span');
        span.className = 'logo-fallback-badge text-[10px] font-extrabold text-[#0949A3] text-center px-1 leading-tight select-none';
        span.textContent = labelText || 'Logo';
        parent.appendChild(span);
      }
    }

    function setLogoImageElement(imgEl, wrapperEl, srcValue, fallbackAlt) {
      if (!imgEl) return;
      const clean = String(srcValue || '').trim();
      if (clean) {
        imgEl.src = clean;
        imgEl.alt = fallbackAlt;
        imgEl.style.display = '';
        imgEl.classList.remove('hidden');
        if (wrapperEl) wrapperEl.classList.remove('hidden');
      } else {
        imgEl.removeAttribute('src');
        imgEl.classList.add('hidden');
        if (wrapperEl) wrapperEl.classList.add('hidden');
      }
    }

    function applySiteConfigToDOM(cfg) {
      document.getElementById('portalInstitutionTitle').textContent = cfg.institutionTitle;
      document.getElementById('portalSubtitleHeading').textContent = cfg.subtitleHeading;
      document.getElementById('portalFooterSignature').textContent = cfg.footerSignature;

      const leftWrapper = document.getElementById('portalLeftLogoWrapper');
      const leftImg = document.getElementById('portalLeftLogoImg');
      if (leftWrapper) leftWrapper.title = cfg.leftLogoSlogan || DEFAULT_SITE_CONFIG.leftLogoSlogan;
      setLogoImageElement(leftImg, leftWrapper, cfg.logoLeftSrc, 'Logo Izquierdo');

      const rightWrapper = document.getElementById('portalRightLogoWrapper');
      const rightImg = document.getElementById('portalRightLogoImg');
      setLogoImageElement(rightImg, rightWrapper, cfg.logoRightSrc, 'Logo Derecho');

      const vehLeftLogo = document.getElementById('vehHeaderLeftLogo');
      if (vehLeftLogo) {
        if (cfg.logoLeftSrc) {
          vehLeftLogo.src = cfg.logoLeftSrc;
          vehLeftLogo.style.display = '';
          vehLeftLogo.classList.remove('hidden');
        } else {
          vehLeftLogo.removeAttribute('src');
          vehLeftLogo.classList.add('hidden');
        }
      }

      const prevLeft = document.getElementById('previewLogoLeft');
      const prevRight = document.getElementById('previewLogoRight');
      if (prevLeft) {
        if (cfg.logoLeftSrc) {
          prevLeft.src = cfg.logoLeftSrc;
          prevLeft.classList.remove('hidden');
        } else {
          prevLeft.removeAttribute('src');
          prevLeft.classList.add('hidden');
        }
      }
      if (prevRight) {
        if (cfg.logoRightSrc) {
          prevRight.src = cfg.logoRightSrc;
          prevRight.classList.remove('hidden');
        } else {
          prevRight.removeAttribute('src');
          prevRight.classList.add('hidden');
        }
      }

      document.getElementById('adminHeaderInst').textContent = cfg.institutionTitle;
      document.getElementById('adminFooterSignature').textContent = cfg.footerSignature;

      document.getElementById('userHeaderInst').textContent = cfg.institutionTitle;
      document.getElementById('userFooterSignature').textContent = cfg.footerSignature;
      document.getElementById('userNoticeTitle').textContent = cfg.noticeTitle;
      document.getElementById('userNoticeBody').textContent = cfg.noticeBody;

      const modulesContainer = document.getElementById('userOperationalModulesList');
      modulesContainer.innerHTML = '';
      String(cfg.operationalModules || '')
        .split(',')
        .map(m => m.trim())
        .filter(Boolean)
        .forEach(mod => {
          const badge = document.createElement('span');
          badge.className = 'px-3 py-1 rounded-full text-xs font-bold bg-[#0D63D6]/10 text-[#0949A3] border border-[#0D63D6]/25';
          badge.textContent = mod;
          modulesContainer.appendChild(badge);
        });

      const backdrop = document.getElementById('alcaldiaBackdrop');
      backdrop.style.backgroundColor = cfg.bgDark;
      backdrop.style.backgroundImage = `
        radial-gradient(circle at 14% 18%, rgba(96, 165, 250, 0.36) 0%, transparent 46%),
        radial-gradient(circle at 86% 22%, rgba(37, 99, 235, 0.42) 0%, transparent 48%),
        radial-gradient(circle at 50% 85%, rgba(13, 99, 214, 0.48) 0%, transparent 55%),
        linear-gradient(135deg, ${cfg.bgDark} 0%, #074196 52%, ${cfg.bgBright} 100%)
      `;
    }

    function showPortalAlert(type, title, message, shake = false) {
      const box = document.getElementById('portalAlert');
      const iconEl = document.getElementById('portalAlertIcon');
      const titleEl = document.getElementById('portalAlertTitle');
      const msgEl = document.getElementById('portalAlertMessage');
      const card = document.getElementById('portalGlassBox');

      box.className = 'mb-4 rounded-2xl px-4 py-3 text-xs sm:text-sm font-medium border shadow-sm';
      if (type === 'error') {
        box.classList.add('bg-red-50/95', 'border-red-300', 'text-red-900');
        iconEl.textContent = '⚠️';
      } else if (type === 'success') {
        box.classList.add('bg-emerald-50/95', 'border-emerald-300', 'text-emerald-900');
        iconEl.textContent = '✅';
      } else {
        box.classList.add('bg-blue-50/95', 'border-blue-300', 'text-blue-900');
        iconEl.textContent = 'ℹ️';
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      box.classList.remove('hidden');

      if (shake && card) {
        card.classList.remove('shake-alert');
        void card.offsetWidth;
        card.classList.add('shake-alert');
      }
    }

    function clearPortalAlert() {
      document.getElementById('portalAlert').classList.add('hidden');
    }

    function handleLoginSubmit(event) {
      event.preventDefault();
      clearPortalAlert();

      const cedulaDigits = extractCedulaDigits(document.getElementById('loginCedula').value);
      const clave = document.getElementById('loginClave').value.trim();

      if (!cedulaDigits) {
        showPortalAlert('error', 'Cédula requerida', 'Ingresa tu número de cédula.', true);
        return;
      }
      if (!clave) {
        showPortalAlert('error', 'Clave requerida', 'Ingresa tu clave de acceso.', true);
        return;
      }

      const usersMap = getUsersMap();

      if (cedulaDigits === MASTER_ADMIN_CEDULA_DIGITS && clave === MASTER_ADMIN_CLAVE) {
        activeSessionUser = usersMap[MASTER_ADMIN_CEDULA_DIGITS] || { ...DEFAULT_ADMIN_OFFICIAL };
        logDailyAccess(activeSessionUser);
        updateSessionHeaderBadge(activeSessionUser);
        speakWelcome();
        openAdminWorkspace(cedulaDigits);
        return;
      }

      const foundUser = usersMap[cedulaDigits];
      if (!foundUser || foundUser.clave !== clave) {
        showPortalAlert('error', 'Credenciales Incorrectas', 'La cédula o clave no coinciden con los registros.', true);
        return;
      }

      activeSessionUser = foundUser;
      logDailyAccess(activeSessionUser);
      updateSessionHeaderBadge(activeSessionUser);
      speakWelcome();

      if (foundUser.role === 'Administrador' || foundUser.role === 'Diseñador') {
        openAdminWorkspace(cedulaDigits);
      } else {
        openUserWorkspace(foundUser);
      }
    }

    function hideAllMainViews() {
      document.getElementById('portalMainCard').classList.add('hidden');
      document.getElementById('adminWorkspace').classList.add('hidden');
      document.getElementById('userWorkspace').classList.add('hidden');
      document.getElementById('vehiclesAppShell').classList.add('hidden');
    }

    function openAdminWorkspace(adminDigits) {
      hideAllMainViews();
      document.getElementById('adminWorkspace').classList.remove('hidden');

      const isDesigner = activeSessionUser && activeSessionUser.role === 'Diseñador';
      const badgeEl = document.getElementById('adminSessionRoleBadge');
      const vehiclesBtn = document.getElementById('adminVehiclesBtn');
      const btnUsers = document.getElementById('adminNavUsersBtn');
      const btnEditor = document.getElementById('adminNavEditorBtn');
      const btnActivity = document.getElementById('adminNavActivityBtn');

      if (isDesigner) {
        document.getElementById('adminActiveSessionTitle').textContent = `Bienvenido Diseñador (${activeSessionUser.fullName})`;
        badgeEl.textContent = 'Diseñador • Solo Editor Web';
        badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white';
        vehiclesBtn.classList.add('hidden');
        btnUsers.classList.add('hidden');
        btnActivity.classList.add('hidden');
        btnEditor.classList.remove('hidden');
        loadConfigIntoEditor();
        switchAdminTab('editor');
      } else {
        const who = activeSessionUser?.fullName || DEFAULT_ADMIN_OFFICIAL.fullName;
        document.getElementById('adminActiveSessionTitle').textContent = `Bienvenido ${who} (Administrador)`;
        badgeEl.textContent = 'Administrador Autorizado';
        badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#0D63D6] text-white';
        vehiclesBtn.classList.remove('hidden');
        btnUsers.classList.remove('hidden');
        btnActivity.classList.remove('hidden');
        btnEditor.classList.add('hidden');
        renderUsersTable();
        renderTodayActivityTable();
        switchAdminTab('users');
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openUserWorkspace(userObj) {
      hideAllMainViews();
      document.getElementById('userWorkspace').classList.remove('hidden');
      document.getElementById('userWelcomeHeading').textContent = `Bienvenido, ${userObj.fullName}`;
      document.getElementById('userMetaInfo').textContent = `Gmail: ${userObj.gmail || 'No registrado'} • Sesión activa`;
      document.getElementById('userCardCedula').textContent = userObj.cedulaFormatted || formatDigitsAsCedula(userObj.cedulaDigits);
      document.getElementById('userCardParroquia').textContent = userObj.parroquia || 'Municipio Zamora';
      applySiteConfigToDOM(getSiteConfig());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function openVehiclesSystemFromSession(roleLabel) {
      if (activeSessionUser && activeSessionUser.role === 'Diseñador') {
        showAdminNotice('El rol Diseñador solo tiene acceso a Editar Página Web en Vivo.', true);
        return;
      }

      hideAllMainViews();
      document.getElementById('vehiclesAppShell').classList.remove('hidden');
      applySiteConfigToDOM(getSiteConfig());

      if (!window._vehiclesInitialized) {
        initVehiclesModule();
        window._vehiclesInitialized = true;
      }
      updateSessionHeaderBadge(activeSessionUser);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function backToRolePanelFromVehicles() {
      if (activeSessionUser && (activeSessionUser.role === 'Administrador' || activeSessionUser.role === 'Diseñador')) {
        openAdminWorkspace(activeSessionUser.cedulaDigits);
      } else if (activeSessionUser) {
        openUserWorkspace(activeSessionUser);
      } else {
        returnToPortalView(true);
      }
    }

    function returnToPortalView(clearSession = false) {
      if (clearSession) {
        activeSessionUser = null;
        document.getElementById('loginForm').reset();
        clearPortalAlert();
      }
      hideAllMainViews();
      document.getElementById('portalMainCard').classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function switchAdminTab(tabName) {
      const isDesigner = activeSessionUser && activeSessionUser.role === 'Diseñador';
      if (tabName === 'editor' && !isDesigner) {
        showAdminNotice('Acceso denegado: solo el usuario con rol Diseñador puede editar la página web en vivo.', true);
        return;
      }
      if (isDesigner && tabName !== 'editor') tabName = 'editor';

      const btnUsers = document.getElementById('adminNavUsersBtn');
      const btnEditor = document.getElementById('adminNavEditorBtn');
      const btnActivity = document.getElementById('adminNavActivityBtn');
      const usersPanel = document.getElementById('adminUsersSubpanel');
      const editorPanel = document.getElementById('adminEditorSubpanel');
      const activityPanel = document.getElementById('adminActivitySubpanel');

      [btnUsers, btnEditor, btnActivity].forEach(b => {
        b.classList.remove('active-role');
        b.classList.add('inactive-role');
      });
      [usersPanel, editorPanel, activityPanel].forEach(p => p.classList.add('hidden'));

      if (tabName === 'users') {
        btnUsers.classList.replace('inactive-role', 'active-role');
        usersPanel.classList.remove('hidden');
      } else if (tabName === 'editor') {
        btnEditor.classList.replace('inactive-role', 'active-role');
        editorPanel.classList.remove('hidden');
      } else {
        btnActivity.classList.replace('inactive-role', 'active-role');
        activityPanel.classList.remove('hidden');
        renderTodayActivityTable();
      }
    }

    function showAdminNotice(message, isError = false) {
      const box = document.getElementById('adminWorkspaceAlert');
      box.className = 'mt-4 rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold border';
      box.classList.add(isError ? 'bg-red-50' : 'bg-emerald-50', isError ? 'border-red-300' : 'border-emerald-300', isError ? 'text-red-900' : 'text-emerald-900');
      box.textContent = message;
      box.classList.remove('hidden');
      setTimeout(() => box.classList.add('hidden'), 4200);
    }

    function handleAdminSaveUser(event) {
      event.preventDefault();
      if (!activeSessionUser || activeSessionUser.role !== 'Administrador') {
        showAdminNotice('Solo los administradores pueden gestionar usuarios.', true);
        return;
      }

      const editingKey = document.getElementById('editingUserKey').value.trim();
      const fullName = document.getElementById('admNombre').value.trim();
      const cedulaDigits = extractCedulaDigits(document.getElementById('admCedula').value);
      const clave = document.getElementById('admClave').value.trim();
      const gmail = document.getElementById('admGmail').value.trim().toLowerCase();
      const parroquia = document.getElementById('admParroquia').value.trim() || 'Guatire';
      const role = document.getElementById('admRol').value;
      const group = document.getElementById('admGrupo').value || 'A';

      if (!fullName || !cedulaDigits || !clave || !gmail) {
        showAdminNotice('Completa Nombre, Cédula, Clave y Gmail.', true);
        return;
      }

      const usersMap = getUsersMap();
      if (editingKey && editingKey !== cedulaDigits) delete usersMap[editingKey];
      const existingUser = usersMap[cedulaDigits];
      const finalRole = (existingUser && existingUser.role === 'Diseñador') ? 'Diseñador' : role;

      usersMap[cedulaDigits] = {
        cedulaDigits,
        cedulaFormatted: formatDigitsAsCedula(cedulaDigits),
        fullName,
        gmail,
        parroquia,
        clave,
        role: finalRole,
        group
      };

      saveUsersMap(usersMap);
      resetAdminUserForm();
      renderUsersTable();
      showAdminNotice(`Usuario ${formatDigitsAsCedula(cedulaDigits)} (${finalRole}) guardado correctamente.`);
    }

    function editUserRecord(cedulaDigits) {
      const u = getUsersMap()[cedulaDigits];
      if (!u) return;
      document.getElementById('editingUserKey').value = u.cedulaDigits;
      document.getElementById('admNombre').value = u.fullName;
      document.getElementById('admCedula').value = u.cedulaFormatted || formatDigitsAsCedula(u.cedulaDigits);
      document.getElementById('admClave').value = u.clave;
      document.getElementById('admGmail').value = u.gmail;
      document.getElementById('admParroquia').value = u.parroquia || '';
      document.getElementById('admRol').value = u.role === 'Administrador' ? 'Administrador' : 'Usuario';
      document.getElementById('admGrupo').value = u.group || 'A';
      document.getElementById('adminUserFormHeading').textContent = `Editando: ${u.cedulaFormatted}`;
      document.getElementById('admSaveUserBtn').textContent = 'Actualizar Usuario';
      document.getElementById('admCancelEditBtn').classList.remove('hidden');
    }

    function resetAdminUserForm() {
      document.getElementById('adminUserCrudForm').reset();
      document.getElementById('editingUserKey').value = '';
      document.getElementById('adminUserFormHeading').textContent = 'Registrar / Asignar Rol';
      document.getElementById('admSaveUserBtn').textContent = 'Guardar Usuario';
      document.getElementById('admCancelEditBtn').classList.add('hidden');
    }

    function toggleUserRole(cedulaDigits) {
      const usersMap = getUsersMap();
      const u = usersMap[cedulaDigits];
      if (!u) return;
      if (cedulaDigits === MASTER_ADMIN_CEDULA_DIGITS) {
        showAdminNotice('El Administrador Maestro siempre conserva el rol de Administrador.', true);
        return;
      }
      u.role = u.role === 'Usuario' ? 'Administrador' : (u.role === 'Administrador' ? 'Diseñador' : 'Usuario');
      usersMap[cedulaDigits] = u;
      saveUsersMap(usersMap);
      renderUsersTable();
      showAdminNotice(`Rol de ${u.fullName} actualizado a: ${u.role}.`);
    }

    function deleteUserRecord(cedulaDigits) {
      if (cedulaDigits === MASTER_ADMIN_CEDULA_DIGITS) {
        showAdminNotice('No se puede eliminar al Administrador Maestro.', true);
        return;
      }
      const usersMap = getUsersMap();
      const u = usersMap[cedulaDigits];
      if (!u) return;
      delete usersMap[cedulaDigits];
      saveUsersMap(usersMap);
      renderUsersTable();
      showAdminNotice(`Usuario ${u.cedulaFormatted} eliminado.`);
    }

    function resetSelectedOrAllUserPasswords() {
      const usersMap = getUsersMap();
      let count = 0;
      Object.keys(usersMap).forEach(k => {
        if (k !== MASTER_ADMIN_CEDULA_DIGITS && k !== DEFAULT_DESIGNER_CEDULA_DIGITS) {
          usersMap[k].clave = '1234';
          count++;
        }
      });
      saveUsersMap(usersMap);
      renderUsersTable();
      showAdminNotice(`Se restableció la clave a "1234" para ${count} usuario(s) estándar.`);
    }

    function renderUsersTable() {
      const usersMap = getUsersMap();
      const filter = (document.getElementById('userFilterInput')?.value || '').trim().toLowerCase();
      const tbody = document.getElementById('usersTableBody');
      const allUsers = Object.values(usersMap);
      document.getElementById('registeredUsersCount').textContent = allUsers.length;

      const filtered = allUsers.filter(u => !filter ||
        (u.cedulaFormatted || '').toLowerCase().includes(filter) ||
        (u.cedulaDigits || '').includes(filter) ||
        (u.fullName || '').toLowerCase().includes(filter) ||
        (u.role || '').toLowerCase().includes(filter)
      );

      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-slate-500 font-medium">No se encontraron cuentas.</td></tr>`;
        return;
      }

      tbody.innerHTML = filtered.map(u => {
        let roleBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Usuario</span>`;
        if (u.role === 'Administrador') roleBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#0D63D6] text-white">Administrador</span>`;
        else if (u.role === 'Diseñador') roleBadge = `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-600 text-white">Diseñador</span>`;

        return `
          <tr class="hover:bg-blue-50/50">
            <td class="py-2.5 px-2 font-bold text-[#0949A3] whitespace-nowrap">${u.cedulaFormatted}</td>
            <td class="py-2.5 px-2">
              <p class="font-bold text-slate-900 leading-tight">${u.fullName}</p>
              <p class="text-[11px] text-slate-500">${u.gmail || ''} • Grupo: <span class="font-bold text-[#0949A3]">${u.group || 'A'}</span> • Clave: <span class="font-mono font-bold text-slate-700">${u.clave}</span></p>
            </td>
            <td class="py-2.5 px-2 whitespace-nowrap">${roleBadge}</td>
            <td class="py-2.5 px-2 text-right whitespace-nowrap space-x-1">
              <button type="button" onclick="toggleUserRole('${u.cedulaDigits}')" class="px-2.5 py-1 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white text-xs font-bold cursor-pointer">Rol</button>
              <button type="button" onclick="editUserRecord('${u.cedulaDigits}')" class="px-2.5 py-1 rounded-full bg-blue-100 hover:bg-[#0D63D6] text-[#0949A3] hover:text-white text-xs font-bold cursor-pointer">Editar</button>
              <button type="button" onclick="deleteUserRecord('${u.cedulaDigits}')" class="px-2.5 py-1 rounded-full bg-red-100 hover:bg-red-600 text-red-700 hover:text-white text-xs font-bold cursor-pointer">Eliminar</button>
            </td>
          </tr>
        `;
      }).join('');
    }

    function loadConfigIntoEditor() {
      const cfg = getSiteConfig();
      document.getElementById('cfgInstitutionTitle').value = cfg.institutionTitle;
      document.getElementById('cfgSubtitleHeading').value = cfg.subtitleHeading;
      document.getElementById('cfgLeftLogoSlogan').value = cfg.leftLogoSlogan;
      document.getElementById('cfgFooterSignature').value = cfg.footerSignature;
      document.getElementById('cfgBgDark').value = cfg.bgDark;
      document.getElementById('cfgBgDarkHex').textContent = cfg.bgDark.toUpperCase();
      document.getElementById('cfgBgBright').value = cfg.bgBright;
      document.getElementById('cfgBgBrightHex').textContent = cfg.bgBright.toUpperCase();
      document.getElementById('cfgNoticeTitle').value = cfg.noticeTitle;
      document.getElementById('cfgNoticeBody').value = cfg.noticeBody;
      document.getElementById('cfgOperationalModules').value = cfg.operationalModules;

      const leftSrc = cfg.logoLeftSrc || '';
      const rightSrc = cfg.logoRightSrc || '';
      document.getElementById('cfgLogoLeftSrc').value = leftSrc.startsWith('data:') ? '(Imagen subida desde archivo)' : leftSrc;
      document.getElementById('cfgLogoLeftSrc').dataset.rawSrc = leftSrc;
      document.getElementById('cfgLogoRightSrc').value = rightSrc.startsWith('data:') ? '(Imagen subida desde archivo)' : rightSrc;
      document.getElementById('cfgLogoRightSrc').dataset.rawSrc = rightSrc;

      const fLeft = document.getElementById('fileLogoLeft');
      const fRight = document.getElementById('fileLogoRight');
      if (fLeft) fLeft.value = '';
      if (fRight) fRight.value = '';

      applySiteConfigToDOM(cfg);
    }

    function readConfigFromEditorInputs() {
      const prevCfg = getSiteConfig();
      const leftInput = document.getElementById('cfgLogoLeftSrc');
      const rightInput = document.getElementById('cfgLogoRightSrc');

      let logoLeftSrc = prevCfg.logoLeftSrc;
      if (leftInput) {
        logoLeftSrc = leftInput.value !== '(Imagen subida desde archivo)' ? leftInput.value.trim() : (leftInput.dataset.rawSrc ?? logoLeftSrc);
      }

      let logoRightSrc = prevCfg.logoRightSrc;
      if (rightInput) {
        logoRightSrc = rightInput.value !== '(Imagen subida desde archivo)' ? rightInput.value.trim() : (rightInput.dataset.rawSrc ?? logoRightSrc);
      }

      return {
        institutionTitle: document.getElementById('cfgInstitutionTitle').value.trim() || DEFAULT_SITE_CONFIG.institutionTitle,
        subtitleHeading: document.getElementById('cfgSubtitleHeading').value.trim() || DEFAULT_SITE_CONFIG.subtitleHeading,
        leftLogoSlogan: document.getElementById('cfgLeftLogoSlogan').value.trim() || DEFAULT_SITE_CONFIG.leftLogoSlogan,
        footerSignature: document.getElementById('cfgFooterSignature').value.trim() || DEFAULT_SITE_CONFIG.footerSignature,
        bgDark: document.getElementById('cfgBgDark').value || DEFAULT_SITE_CONFIG.bgDark,
        bgBright: document.getElementById('cfgBgBright').value || DEFAULT_SITE_CONFIG.bgBright,
        noticeTitle: document.getElementById('cfgNoticeTitle').value.trim() || DEFAULT_SITE_CONFIG.noticeTitle,
        noticeBody: document.getElementById('cfgNoticeBody').value.trim() || DEFAULT_SITE_CONFIG.noticeBody,
        operationalModules: document.getElementById('cfgOperationalModules').value.trim() || DEFAULT_SITE_CONFIG.operationalModules,
        logoLeftSrc,
        logoRightSrc
      };
    }

    function handleLogoFileUpload(side, fileInput) {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') {
        showAdminNotice('Solo el usuario con rol Diseñador puede cambiar los logos.', true);
        fileInput.value = '';
        return;
      }
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        showAdminNotice('Selecciona un archivo de imagen válido.', true);
        fileInput.value = '';
        return;
      }
      if (file.size > 1.5 * 1024 * 1024) {
        showAdminNotice('La imagen supera 1.5 MB; elige un archivo más liviano.', true);
        fileInput.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const textInput = document.getElementById(side === 'left' ? 'cfgLogoLeftSrc' : 'cfgLogoRightSrc');
        if (textInput) {
          textInput.dataset.rawSrc = String(reader.result || '');
          textInput.value = '(Imagen subida desde archivo)';
        }
        previewLiveConfigFromInputs();
        showAdminNotice(`Logo ${side === 'left' ? 'izquierdo' : 'derecho'} cargado. Haz clic en "Guardar Cambios".`);
      };
      reader.readAsDataURL(file);
    }

    function handleLogoUrlInput(side, value) {
      const textInput = document.getElementById(side === 'left' ? 'cfgLogoLeftSrc' : 'cfgLogoRightSrc');
      if (textInput) textInput.dataset.rawSrc = value.trim();
      previewLiveConfigFromInputs();
    }

    function clearSingleLogo(side) {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') {
        showAdminNotice('Solo el usuario con rol Diseñador puede modificar los logos.', true);
        return;
      }
      const textInput = document.getElementById(side === 'left' ? 'cfgLogoLeftSrc' : 'cfgLogoRightSrc');
      const fileInput = document.getElementById(side === 'left' ? 'fileLogoLeft' : 'fileLogoRight');
      if (textInput) { textInput.value = ''; textInput.dataset.rawSrc = ''; }
      if (fileInput) fileInput.value = '';
      previewLiveConfigFromInputs();
    }

    function resetLogosToDefault() {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') {
        showAdminNotice('Solo el usuario con rol Diseñador puede restaurar los logos.', true);
        return;
      }
      const leftInput = document.getElementById('cfgLogoLeftSrc');
      const rightInput = document.getElementById('cfgLogoRightSrc');
      const fLeft = document.getElementById('fileLogoLeft');
      const fRight = document.getElementById('fileLogoRight');
      if (leftInput) { leftInput.value = DEFAULT_SITE_CONFIG.logoLeftSrc; leftInput.dataset.rawSrc = DEFAULT_SITE_CONFIG.logoLeftSrc; }
      if (rightInput) { rightInput.value = DEFAULT_SITE_CONFIG.logoRightSrc; rightInput.dataset.rawSrc = DEFAULT_SITE_CONFIG.logoRightSrc; }
      if (fLeft) fLeft.value = '';
      if (fRight) fRight.value = '';
      previewLiveConfigFromInputs();
      showAdminNotice('Logos restaurados a los valores originales.');
    }

    function previewLiveConfigFromInputs() {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') return;
      const cfg = readConfigFromEditorInputs();
      document.getElementById('cfgBgDarkHex').textContent = cfg.bgDark.toUpperCase();
      document.getElementById('cfgBgBrightHex').textContent = cfg.bgBright.toUpperCase();
      applySiteConfigToDOM(cfg);
    }

    function saveSiteConfigChanges() {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') {
        showAdminNotice('Solo el usuario con rol Diseñador puede guardar cambios en la página web.', true);
        return;
      }
      const cfg = readConfigFromEditorInputs();
      if (!saveSiteConfig(cfg)) return;
      applySiteConfigToDOM(cfg);
      showAdminNotice('Cambios guardados en localStorage.');
    }

    function restoreDefaultSiteConfig() {
      if (!activeSessionUser || activeSessionUser.role !== 'Diseñador') {
        showAdminNotice('Solo el usuario con rol Diseñador puede restaurar el diseño.', true);
        return;
      }
      if (!saveSiteConfig({ ...DEFAULT_SITE_CONFIG })) return;
      loadConfigIntoEditor();
      applySiteConfigToDOM(DEFAULT_SITE_CONFIG);
      showAdminNotice('Valores institucionales por defecto restaurados.');
    }

    function openRecoveryModal() {
      recoveryVerifiedDigits = null;
      document.getElementById('recoveryForm').reset();
      document.getElementById('recoveryNewPassBlock').classList.add('hidden');
      document.getElementById('recoverySubmitBtn').textContent = 'Verificar Datos y Enviar Código';
      document.getElementById('recoveryAlert').classList.add('hidden');
      document.getElementById('recoveryModal').classList.remove('hidden');
    }

    function closeRecoveryModal() {
      document.getElementById('recoveryModal').classList.add('hidden');
    }

    function showRecoveryAlert(message, isError = false) {
      const box = document.getElementById('recoveryAlert');
      box.className = 'mt-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold border';
      box.classList.add(isError ? 'bg-red-50' : 'bg-emerald-50', isError ? 'border-red-300' : 'border-emerald-300', isError ? 'text-red-900' : 'text-emerald-900');
      box.textContent = message;
      box.classList.remove('hidden');
    }

    function handleRecoverySubmit(event) {
      event.preventDefault();
      const digits = extractCedulaDigits(document.getElementById('recCedula').value);
      const gmail = document.getElementById('recGmail').value.trim().toLowerCase();
      const usersMap = getUsersMap();

      if (!recoveryVerifiedDigits) {
        const user = usersMap[digits];
        if (!user || (user.gmail || '').toLowerCase() !== gmail) {
          showRecoveryAlert('La cédula y el correo Gmail no coinciden con ningún registro.', true);
          return;
        }
        recoveryVerifiedDigits = digits;
        document.getElementById('recoveryNewPassBlock').classList.remove('hidden');
        document.getElementById('recoverySubmitBtn').textContent = 'Guardar Nueva Clave';
        showRecoveryAlert(`Identidad verificada (${user.fullName}). Ingresa tu nueva clave.`);
        return;
      }

      const newPass = document.getElementById('recNewClave').value.trim();
      const confirmPass = document.getElementById('recConfirmClave').value.trim();
      if (!newPass || newPass !== confirmPass) {
        showRecoveryAlert('Las claves no coinciden o están vacías.', true);
        return;
      }

      usersMap[recoveryVerifiedDigits].clave = newPass;
      saveUsersMap(usersMap);
      closeRecoveryModal();
      showPortalAlert('success', 'Clave Actualizada', 'Tu clave ha sido restablecida. Ya puedes ingresar.');
    }

    const CHECKLIST_BLOCKS = [
      { key: 'MECANICA', title: 'MECÁNICA Y FLUIDOS', icon: 'fa-wrench' },
      { key: 'LUCES', title: 'LUCES Y SEÑALIZACIÓN', icon: 'fa-lightbulb' },
      { key: 'ACCESORIOS', title: 'ACCESORIOS Y SEGURIDAD', icon: 'fa-shield-halved' },
      { key: 'CARROCERIA', title: 'CARROCERÍA Y CABINA', icon: 'fa-truck-medical' }
    ];

    const BASE_CHECKLIST_ITEMS = [
      { id: 1,  name: "Aceite de Motor",           cat: "MECANICA",   icon: "fa-oil-can" },
      { id: 2,  name: "Agua / Refrigerante",       cat: "MECANICA",   icon: "fa-droplet" },
      { id: 3,  name: "Batería",                   cat: "MECANICA",   icon: "fa-car-battery" },
      { id: 4,  name: "Amortiguadores",            cat: "MECANICA",   icon: "fa-sliders" },
      { id: 5,  name: "Empacaduras",               cat: "MECANICA",   icon: "fa-ring" },
      { id: 6,  name: "Sistema de Enfriamiento",   cat: "MECANICA",   icon: "fa-temperature-half" },
      { id: 7,  name: "Sistema de Frenos",         cat: "MECANICA",   icon: "fa-circle-stop" },
      { id: 8,  name: "Mangueras",                 cat: "MECANICA",   icon: "fa-water" },
      { id: 9,  name: "Motor",                     cat: "MECANICA",   icon: "fa-gears" },
      { id: 10, name: "Motor de Arranque",         cat: "MECANICA",   icon: "fa-bolt" },
      { id: 11, name: "Radiador",                  cat: "MECANICA",   icon: "fa-fan" },
      { id: 12, name: "Tapa de Aceite",            cat: "MECANICA",   icon: "fa-circle-dot" },
      { id: 13, name: "Tapa de Radiador",          cat: "MECANICA",   icon: "fa-circle-dot" },
      { id: 14, name: "Transmisión",               cat: "MECANICA",   icon: "fa-gear" },
      { id: 15, name: "Escapes",                   cat: "MECANICA",   icon: "fa-smog" },

      { id: 16, name: "Alarma",                    cat: "LUCES",      icon: "fa-bell" },
      { id: 17, name: "Faros Delanteros",          cat: "LUCES",      icon: "fa-sun" },
      { id: 18, name: "Luces de Cruce",            cat: "LUCES",      icon: "fa-arrows-left-right" },
      { id: 19, name: "Luces de Freno",            cat: "LUCES",      icon: "fa-circle-exclamation" },
      { id: 20, name: "Luces de Retroceso",        cat: "LUCES",      icon: "fa-backward" },
      { id: 21, name: "Luces de Techo",            cat: "LUCES",      icon: "fa-lightbulb" },
      { id: 22, name: "Luces de Emergencia",       cat: "LUCES",      icon: "fa-triangle-exclamation" },
      { id: 23, name: "Marca Velocidad / Tablero", cat: "LUCES",      icon: "fa-gauge-high" },
      { id: 24, name: "Sirena / Coctelera",        cat: "LUCES",      icon: "fa-tower-broadcast" },
      { id: 25, name: "Luz Interna Cabina",        cat: "LUCES",      icon: "fa-lamp" },
      { id: 26, name: "Luz Compartimiento Médico", cat: "LUCES",      icon: "fa-kit-medical" },
      { id: 27, name: "Luces Laterales",           cat: "LUCES",      icon: "fa-eye" },
      { id: 28, name: "Luz de Placa",              cat: "LUCES",      icon: "fa-id-card" },
      { id: 29, name: "Indicador Combustible",     cat: "LUCES",      icon: "fa-gas-pump" },
      { id: 30, name: "Indicador Temperatura",     cat: "LUCES",      icon: "fa-temperature-three-quarters" },
      { id: 31, name: "Testigos de Tablero",       cat: "LUCES",      icon: "fa-circle-info" },
      { id: 32, name: "Reflectores Traseros",      cat: "LUCES",      icon: "fa-diamond" },
      { id: 33, name: "Luz Antiniebla",            cat: "LUCES",      icon: "fa-cloud-sun" },

      { id: 34, name: "ELEVADOR (GATO)",           cat: "ACCESORIOS", icon: "fa-arrow-up-from-bracket" },
      { id: 35, name: "CAJA DE HERRAMIENTAS",      cat: "ACCESORIOS", icon: "fa-toolbox" },
      { id: 36, name: "CAUCHO DE REPUESTO",        cat: "ACCESORIOS", icon: "fa-life-ring" },
      { id: 37, name: "CAUCHO DELANTERO",          cat: "ACCESORIOS", icon: "fa-circle-notch" },
      { id: 38, name: "CAUCHOS TRASERO",           cat: "ACCESORIOS", icon: "fa-circle-notch" },
      { id: 39, name: "CORNETA ELÉCTRICA",         cat: "ACCESORIOS", icon: "fa-bullhorn" },
      { id: 40, name: "CUÑA",                      cat: "ACCESORIOS", icon: "fa-play" },
      { id: 41, name: "EXTINTOR DE INCENDIO",      cat: "ACCESORIOS", icon: "fa-fire-extinguisher" },
      { id: 42, name: "FARO PILOTO",               cat: "ACCESORIOS", icon: "fa-eye" },
      { id: 43, name: "TRIANGULO DE SEG.",         cat: "ACCESORIOS", icon: "fa-triangle-exclamation" },
      { id: 44, name: "LINTERNA DE MANO",          cat: "ACCESORIOS", icon: "" },
      { id: 45, name: "LLAVE DE CRUZ",             cat: "ACCESORIOS", icon: "fa-plus" },
      { id: 46, name: "PALANCA GATO",              cat: "ACCESORIOS", icon: "fa-equals" },
      { id: 47, name: "PENETRADOR",                cat: "ACCESORIOS", icon: "fa-volume-high" },
      { id: 48, name: "RADIO AM FM",               cat: "ACCESORIOS", icon: "fa-radio" },
      { id: 49, name: "RADIO UHB",                 cat: "ACCESORIOS", icon: "fa-walkie-talkie" },

      { id: 50, name: "Aire Acondicionado",        cat: "CARROCERIA", icon: "fa-snowflake" },
      { id: 51, name: "Alfombras",                 cat: "CARROCERIA", icon: "fa-rug" },
      { id: 52, name: "Asientos",                  cat: "CARROCERIA", icon: "fa-chair" },
      { id: 53, name: "Bomper Delantero/Trasero",  cat: "CARROCERIA", icon: "fa-car-side" },
      { id: 54, name: "Capot",                     cat: "CARROCERIA", icon: "fa-car" },
      { id: 55, name: "Cerraduras y Manillas",     cat: "CARROCERIA", icon: "fa-key" },
      { id: 56, name: "Cinturón de Seguridad",     cat: "CARROCERIA", icon: "fa-user-shield" },
      { id: 57, name: "Espejos Retrovisores",      cat: "CARROCERIA", icon: "fa-clone" },
      { id: 58, name: "Limpiaparabrisas",          cat: "CARROCERIA", icon: "fa-wind" },
      { id: 59, name: "Parabrisas Delantero/Tras.",cat: "CARROCERIA", icon: "fa-window-maximize" },
      { id: 60, name: "Pintura y Carrocería",      cat: "CARROCERIA", icon: "fa-brush" },
      { id: 61, name: "Placas y Emblemas",         cat: "CARROCERIA", icon: "fa-id-badge" },
      { id: 62, name: "Volante y Tapicería",       cat: "CARROCERIA", icon: "fa-compass" },
      { id: 63, name: "Camilla / Equipos Médicos", cat: "CARROCERIA", icon: "fa-bed-pulse" }
    ];

    let customChecklistItems = JSON.parse(localStorage.getItem('zamora_custom_items_v1') || '[]');
    let checklistState = {};
    let currentCategoryFilter = 'ALL';
    let inspectionsHistory = JSON.parse(localStorage.getItem('zamora_pc_inspections_v1') || '[]');
    let officialsDB = JSON.parse(localStorage.getItem('zamora_pc_officials_v1') || '[]');
    const sigPads = {};

    function getAllChecklistItems() {
      return [...BASE_CHECKLIST_ITEMS, ...customChecklistItems];
    }

    function initVehiclesModule() {
      const today = new Date().toISOString().split('T')[0];
      document.getElementById('entrega_fecha').value = today;
      document.getElementById('recibe_fecha').value = today;

      renderChecklist();
      updateProgress();
      renderHistory();
      renderOfficialsDatalist();
      renderUnitsDatalist();
      updateBadges();

      initSignaturePad('entrega');
      initSignaturePad('recibe');
    }

    function updateCategoryCounters() {
      const allItems = getAllChecklistItems();
      const total = allItems.length;

      document.getElementById('total-items-label').textContent = total;
      document.getElementById('checklist-header-count').textContent = total;
      const allEl = document.getElementById('cat-count-ALL');
      if (allEl) allEl.textContent = total;

      CHECKLIST_BLOCKS.forEach(blk => {
        const el = document.getElementById(`cat-count-${blk.key}`);
        if (el) {
          el.textContent = allItems.filter(i => i.cat === blk.key).length;
        }
      });
    }

    function renderChecklist() {
      const container = document.getElementById('checklist-container');
      const searchVal = (document.getElementById('checklist-search').value || '').trim().toLowerCase();
      const allItems = getAllChecklistItems();

      updateCategoryCounters();

      const blocksToShow = currentCategoryFilter === 'ALL'
        ? CHECKLIST_BLOCKS
        : CHECKLIST_BLOCKS.filter(b => b.key === currentCategoryFilter);

      let htmlOutput = '';

      blocksToShow.forEach(blk => {
        const blockItems = allItems.filter(item => {
          if (item.cat !== blk.key) return false;
          if (searchVal && !item.name.toLowerCase().includes(searchVal)) return false;
          return true;
        });

        if (!blockItems.length) return;

        const rowsHTML = blockItems.map(item => {
          const val = checklistState[item.id] || '';
          const isCustom = item.id > 63;
          const iconHTML = item.icon ? `<i class="fa-solid ${item.icon}"></i>` : '';

          return `
            <div class="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 shadow-2xs transition">
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-8 h-8 rounded-lg bg-[#EBF3FE] text-[#0047AB] flex items-center justify-center text-xs shrink-0">
                  ${iconHTML}
                </div>
                <span class="font-extrabold text-slate-800 text-[11px] sm:text-xs uppercase tracking-tight leading-tight">
                  ${item.name}
                </span>
                ${isCustom ? `
                  <button type="button" onclick="removeCustomItem(${item.id})" class="text-red-400 hover:text-red-600 text-xs px-1 shrink-0 cursor-pointer" title="Eliminar ítem personalizado">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>` : ''}
              </div>

              <div class="flex items-center gap-1 shrink-0">
                <button type="button" onclick="setItemState(${item.id}, 'B')" title="Bueno"
                        class="px-2 py-1.5 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${val === 'B' ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs' : 'bg-white text-emerald-700 border-slate-200 hover:bg-emerald-50'}">
                  <span class="text-[10px]">✓</span><span>Bueno</span>
                </button>
                <button type="button" onclick="setItemState(${item.id}, 'R')" title="Regular"
                        class="px-2 py-1.5 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${val === 'R' ? 'bg-amber-500 text-white border-amber-500 shadow-xs' : 'bg-white text-amber-700 border-slate-200 hover:bg-amber-50'}">
                  <span class="text-[10px]">—</span><span>Regular</span>
                </button>
                <button type="button" onclick="setItemState(${item.id}, 'M')" title="Malo"
                        class="px-2 py-1.5 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${val === 'M' ? 'bg-red-600 text-white border-red-600 shadow-xs' : 'bg-white text-red-600 border-slate-200 hover:bg-red-50'}">
                  <span class="text-[10px]">✕</span><span>Malo</span>
                </button>
                <button type="button" onclick="setItemState(${item.id}, 'F')" title="Falta"
                        class="px-2 py-1.5 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 cursor-pointer ${val === 'F' ? 'bg-slate-700 text-white border-slate-700 shadow-xs' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'}">
                  <span class="text-[10px]">⊘</span><span>Falta</span>
                </button>
              </div>
            </div>
          `;
        }).join('');

        htmlOutput += `
          <div id="block-${blk.key}" class="space-y-3 scroll-mt-24">
            <div class="flex items-center gap-2 px-1">
              <span class="text-[#0047AB] text-xs">
                <i class="fa-solid ${blk.icon}"></i>
              </span>
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-[#0047AB]">
                ${blk.title}
              </h3>
              <span class="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E3EEFC] text-[#0047AB]">
                ${blockItems.length}
              </span>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
              ${rowsHTML}
            </div>
          </div>
        `;
      });

      container.innerHTML = htmlOutput || `
        <div class="p-8 text-center text-slate-400 text-sm">
          No hay ítems que coincidan con el filtro seleccionado.
        </div>
      `;
    }

    function setItemState(id, state) {
      if (checklistState[id] === state) {
        delete checklistState[id];
      } else {
        checklistState[id] = state;
      }
      renderChecklist();
      updateProgress();
    }

    function markAllGood() {
      getAllChecklistItems().forEach(item => { checklistState[item.id] = 'B'; });
      renderChecklist();
      updateProgress();
      showToast('Todos los ítems marcados como Bueno', 'success');
    }

    function updateProgress() {
      const total = getAllChecklistItems().length;
      const done = Object.keys(checklistState).length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      document.getElementById('progress-text').textContent = `${done} / ${total} evaluados (${pct}%)`;
      document.getElementById('progress-bar').style.width = `${pct}%`;
      updateCategoryCounters();
    }

    function filterChecklist() { renderChecklist(); }

    function filterCategory(cat) {
      currentCategoryFilter = cat;
      document.querySelectorAll('.cat-tab').forEach(btn => {
        const isActive = btn.dataset.cat === cat;
        btn.className = isActive
          ? 'cat-tab px-3.5 py-2.5 rounded-t-xl border border-b-0 border-slate-200 bg-[#F8FAFC] text-[#0047AB] flex items-center gap-1.5 shrink-0 -mb-px transition cursor-pointer'
          : 'cat-tab px-3.5 py-2.5 rounded-t-xl border border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 transition cursor-pointer';
      });
      renderChecklist();
    }

    function addCustomChecklistItem() {
      const nameInput = document.getElementById('custom-item-name');
      const catInput = document.getElementById('custom-item-cat');
      const name = nameInput.value.trim();
      if (!name) { showToast('Escriba el nombre del ítem', 'error'); return; }
      const nextId = getAllChecklistItems().reduce((max, i) => Math.max(max, i.id), 63) + 1;
      customChecklistItems.push({ id: nextId, name, cat: catInput.value, icon: 'fa-plus' });
      localStorage.setItem('zamora_custom_items_v1', JSON.stringify(customChecklistItems));
      nameInput.value = '';
      renderChecklist();
      updateProgress();
      showToast('Ítem agregado al bloque seleccionado', 'success');
    }

    function removeCustomItem(id) {
      customChecklistItems = customChecklistItems.filter(i => i.id !== id);
      delete checklistState[id];
      localStorage.setItem('zamora_custom_items_v1', JSON.stringify(customChecklistItems));
      renderChecklist();
      updateProgress();
    }

    function setFuel(val) {
      document.getElementById('vehiculo_gasolina').value = val;
      document.getElementById('fuel-label').textContent = val === 'Reserva' ? 'Reserva (E)' : (val === 'Full' ? 'Full (F)' : `${val} Tanque`);
      document.querySelectorAll('.fuel-btn').forEach(btn => {
        btn.className = btn.dataset.val === val
          ? 'fuel-btn py-2 rounded-lg text-xs font-bold transition bg-zamora-blue text-white shadow-xs'
          : 'fuel-btn py-2 rounded-lg text-xs font-bold transition text-slate-600 hover:bg-white';
      });
    }

    function initSignaturePad(key) {
      const canvas = document.getElementById(`sig-${key}`);
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      let drawing = false;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width || 300;
      canvas.height = rect.height || 144;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const getPos = (e) => {
        const r = canvas.getBoundingClientRect();
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        const cy = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: cx - r.left, y: cy - r.top };
      };
      const start = (e) => { drawing = true; const p = getPos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
      const move = (e) => { if (!drawing) return; e.preventDefault(); const p = getPos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
      const end = () => { drawing = false; };

      canvas.addEventListener('mousedown', start);
      canvas.addEventListener('mousemove', move);
      window.addEventListener('mouseup', end);
      canvas.addEventListener('touchstart', start, { passive: false });
      canvas.addEventListener('touchmove', move, { passive: false });
      canvas.addEventListener('touchend', end);

      sigPads[key] = { canvas, ctx };
    }

    function clearSignature(key) {
      const pad = sigPads[key];
      if (pad) pad.ctx.clearRect(0, 0, pad.canvas.width, pad.canvas.height);
    }

    function normalizeCI(ci) { return String(ci || '').replace(/\D/g, ''); }
    function openOfficialsModal() { document.getElementById('officials-modal').classList.remove('hidden'); renderOfficialsList(); }
    function closeOfficialsModal() { document.getElementById('officials-modal').classList.add('hidden'); }

    function handleSaveOfficial(e) {
      e.preventDefault();
      const editId = document.getElementById('official_edit_id').value;
      const nombre = document.getElementById('official_nombre').value.trim();
      const ci = document.getElementById('official_ci').value.trim();
      if (!nombre || !ci) return;

      if (editId) {
        const idx = officialsDB.findIndex(o => o.id === editId);
        if (idx !== -1) officialsDB[idx] = { id: editId, nombre, ci };
      } else {
        officialsDB.push({ id: Date.now().toString(), nombre, ci });
      }

      localStorage.setItem('zamora_pc_officials_v1', JSON.stringify(officialsDB));
      resetOfficialForm();
      renderOfficialsList();
      renderOfficialsDatalist();
      updateBadges();
      showToast('Funcionario guardado', 'success');
    }

    function resetOfficialForm() {
      document.getElementById('official-form').reset();
      document.getElementById('official_edit_id').value = '';
      document.getElementById('official-form-title').innerHTML = '<i class="fa-solid fa-user-plus"></i> Nuevo Funcionario';
      document.getElementById('official-cancel-edit').classList.add('hidden');
    }

    function editOfficial(id) {
      const o = officialsDB.find(x => x.id === id);
      if (!o) return;
      document.getElementById('official_edit_id').value = o.id;
      document.getElementById('official_nombre').value = o.nombre;
      document.getElementById('official_ci').value = o.ci;
      document.getElementById('official-form-title').innerHTML = '<i class="fa-solid fa-pen"></i> Editando Funcionario';
      document.getElementById('official-cancel-edit').classList.remove('hidden');
    }

    function deleteOfficial(id) {
      officialsDB = officialsDB.filter(o => o.id !== id);
      localStorage.setItem('zamora_pc_officials_v1', JSON.stringify(officialsDB));
      renderOfficialsList();
      renderOfficialsDatalist();
      updateBadges();
    }

    function seedSampleOfficials() {
      const samples = [
        { id: 's1', nombre: 'Francisco Pérez', ci: 'V-12.345.678' },
        { id: 's2', nombre: 'Luis Gómez', ci: 'V-18.765.432' },
        { id: 's3', nombre: 'José Rodríguez', ci: 'V-14.222.333' }
      ];
      samples.forEach(s => {
        if (!officialsDB.some(o => normalizeCI(o.ci) === normalizeCI(s.ci))) officialsDB.push(s);
      });
      localStorage.setItem('zamora_pc_officials_v1', JSON.stringify(officialsDB));
      renderOfficialsList();
      renderOfficialsDatalist();
      updateBadges();
      showToast('Funcionarios de ejemplo cargados', 'success');
    }

    function renderOfficialsList() {
      const container = document.getElementById('officials-list');
      const q = (document.getElementById('officials-search').value || '').toLowerCase();
      const filtered = officialsDB.filter(o => o.nombre.toLowerCase().includes(q) || o.ci.toLowerCase().includes(q));
      if (!filtered.length) {
        container.innerHTML = `<p class="text-center text-xs text-slate-400 py-4">No hay funcionarios registrados.</p>`;
        return;
      }
      container.innerHTML = filtered.map(o => `
        <div class="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
          <div>
            <p class="font-bold text-slate-800">${o.nombre}</p>
            <p class="text-slate-500">C.I.: ${o.ci}</p>
          </div>
          <div class="flex gap-1.5">
            <button type="button" onclick="editOfficial('${o.id}')" class="px-2.5 py-1 bg-blue-100 text-zamora-blue rounded-lg font-bold">Editar</button>
            <button type="button" onclick="deleteOfficial('${o.id}')" class="px-2.5 py-1 bg-red-100 text-red-600 rounded-lg font-bold">Eliminar</button>
          </div>
        </div>
      `).join('');
    }

    function renderOfficialsDatalist() {
      document.getElementById('funcionarios-datalist').innerHTML = officialsDB.map(o => `<option value="${o.nombre}">`).join('');
      document.getElementById('funcionarios-ci-datalist').innerHTML = officialsDB.map(o => `<option value="${o.ci}">`).join('');
    }

    function findOfficialByDigits(digits) {
      if (!digits || digits.length < 6) return null;
      const fromOfficials = officialsDB.find(o => normalizeCI(o.ci) === digits);
      if (fromOfficials) {
        return { nombre: fromOfficials.nombre, ci: fromOfficials.ci };
      }
      const usersMap = getUsersMap();
      const fromUsers = usersMap[digits];
      if (fromUsers) {
        return { nombre: fromUsers.fullName, ci: fromUsers.cedulaFormatted || formatDigitsAsCedula(digits), group: fromUsers.group || 'A' };
      }
      return null;
    }

    function onOfficialInput(role, field) {
      const nameInput = document.getElementById(`${role}_nombre`);
      const ciInput = document.getElementById(`${role}_ci`);
      const groupInput = document.getElementById(`${role}_grupo`);
      const badge = document.getElementById(`${role}_match_badge`);
      const badgeText = document.getElementById(`${role}_match_text`);

      const norm = normalizeCI(ciInput.value);
      if (!norm) {
        if (field === 'ci') nameInput.value = '';
        if (groupInput) groupInput.value = '';
        if (badge) badge.classList.add('hidden');
        return;
      }

      const match = findOfficialByDigits(norm);
      if (match) {
        nameInput.value = match.nombre;
        if (groupInput) groupInput.value = match.group ? `Grupo ${match.group}` : '—';
        if (badge && badgeText) {
          badgeText.textContent = `C.I. ${match.ci} — ${match.nombre}${match.group ? ' (Grupo ' + match.group + ')' : ''}`;
          badge.classList.remove('hidden');
        }
      } else {
        if (field === 'ci') nameInput.value = '';
        if (groupInput) groupInput.value = '';
        if (badge) badge.classList.add('hidden');
      }
    }

    function collectInspectionData() {
      const entregaCi = document.getElementById('entrega_ci').value.trim();
      const recibeCi = document.getElementById('recibe_ci').value.trim();
      const entregaNombre = extractCedulaDigits(entregaCi) ? document.getElementById('entrega_nombre').value.trim() : '';
      const recibeNombre = extractCedulaDigits(recibeCi) ? document.getElementById('recibe_nombre').value.trim() : '';

      return {
        id: Date.now().toString(),
        createdAt: new Date().toISOString(),
        sessionOfficial: activeSessionUser || { ...DEFAULT_ADMIN_OFFICIAL },
        entrega: {
          nombre: entregaNombre,
          ci: entregaCi,
          grupo: document.getElementById('entrega_grupo').value.trim(),
          fecha: document.getElementById('entrega_fecha').value
        },
        recibe: {
          nombre: recibeNombre,
          ci: recibeCi,
          grupo: document.getElementById('recibe_grupo').value.trim(),
          fecha: document.getElementById('recibe_fecha').value
        },
        vehiculo: {
          codigo: document.getElementById('vehiculo_codigo').value.trim().toUpperCase(),
          marca: document.getElementById('vehiculo_marca').value.trim(),
          placas: document.getElementById('vehiculo_placas').value.trim().toUpperCase(),
          km: document.getElementById('vehiculo_km').value.trim(),
          gasolina: document.getElementById('vehiculo_gasolina').value
        },
        checklist: { ...checklistState },
        itemsSnapshot: getAllChecklistItems(),
        observaciones: document.getElementById('observaciones').value.trim(),
        sigEntrega: sigPads.entrega ? sigPads.entrega.canvas.toDataURL() : '',
        sigRecibe: sigPads.recibe ? sigPads.recibe.canvas.toDataURL() : ''
      };
    }

    function handleSaveInspection(e) {
      e.preventDefault();
      const record = collectInspectionData();
      inspectionsHistory.unshift(record);
      localStorage.setItem('zamora_pc_inspections_v1', JSON.stringify(inspectionsHistory));
      updateBadges();
      renderHistory();
      showToast('Recepción guardada en el historial', 'success');
      return record;
    }

    function saveAndPrint() {
      const form = document.getElementById('inspection-form');
      if (!form.reportValidity()) return;
      const record = collectInspectionData();
      inspectionsHistory.unshift(record);
      localStorage.setItem('zamora_pc_inspections_v1', JSON.stringify(inspectionsHistory));
      updateBadges();
      renderHistory();
      openPrintModal(record.id);
    }

    function renderHistory() {
      const container = document.getElementById('history-list');
      const q = (document.getElementById('history-search').value || '').toLowerCase();
      const filtered = inspectionsHistory.filter(r =>
        (r.vehiculo.codigo || '').toLowerCase().includes(q) ||
        r.vehiculo.marca.toLowerCase().includes(q) ||
        r.vehiculo.placas.toLowerCase().includes(q) ||
        (r.entrega.nombre || '').toLowerCase().includes(q) ||
        (r.entrega.ci || '').toLowerCase().includes(q) ||
        (r.recibe.nombre || '').toLowerCase().includes(q) ||
        (r.recibe.ci || '').toLowerCase().includes(q) ||
        r.entrega.fecha.includes(q)
      );

      if (!filtered.length) {
        container.innerHTML = `<div class="col-span-full bg-white rounded-2xl p-8 text-center text-slate-400 text-sm border border-slate-200">No hay registros guardados aún.</div>`;
        return;
      }

      container.innerHTML = filtered.map(r => {
        const hasEntregaCi = Boolean(extractCedulaDigits(r.entrega.ci));
        const hasRecibeCi = Boolean(extractCedulaDigits(r.recibe.ci));
        const entregaLine = hasEntregaCi
          ? `<p class="text-xs text-slate-600 mt-1"><strong>Entrega:</strong> ${r.entrega.nombre || 'Sin nombre'} (${r.entrega.ci})</p>`
          : '';
        const recibeLine = hasRecibeCi
          ? `<p class="text-xs text-slate-600"><strong>Recibe:</strong> ${r.recibe.nombre || 'Sin nombre'} (${r.recibe.ci})</p>`
          : '';

        return `
          <div class="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col justify-between gap-3">
            <div>
              <div class="flex justify-between items-start gap-2">
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${r.vehiculo.codigo ? `<span class="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-zamora-blue text-white">${r.vehiculo.codigo}</span>` : ''}
                  <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-zamora-light text-zamora-blue">${r.vehiculo.placas}</span>
                </div>
                <span class="text-xs text-slate-400 font-medium">${r.entrega.fecha}</span>
              </div>
              <h3 class="font-extrabold text-slate-900 text-base mt-1.5">${r.vehiculo.marca}</h3>
              ${entregaLine}
              ${recibeLine}
            </div>
            <div class="flex gap-2 pt-2 border-t border-slate-100">
              <button type="button" onclick="openPrintModal('${r.id}')" class="flex-1 bg-zamora-blue hover:bg-zamora-dark text-white py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5">
                <i class="fa-solid fa-file-pdf"></i> Ver Acta / PDF
              </button>
              <button type="button" onclick="deleteHistoryItem('${r.id}')" class="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-bold transition">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    function openPrintModal(id) {
      const r = inspectionsHistory.find(x => x.id === id);
      if (!r) return;
      const items = r.itemsSnapshot || BASE_CHECKLIST_ITEMS;
      const cfg = getSiteConfig();

      const hasEntregaCi = Boolean(extractCedulaDigits(r.entrega.ci));
      const hasRecibeCi = Boolean(extractCedulaDigits(r.recibe.ci));

      const entregaTexto = hasEntregaCi
        ? `<div><strong>Entrega:</strong> ${r.entrega.nombre ? r.entrega.nombre + ' ' : ''}(C.I. ${r.entrega.ci})${r.entrega.grupo ? ' — ' + r.entrega.grupo : ''} - ${r.entrega.fecha}</div>`
        : `<div><strong>Entrega:</strong> — (Sin cédula)</div>`;

      const recibeTexto = hasRecibeCi
        ? `<div><strong>Recibe:</strong> ${r.recibe.nombre ? r.recibe.nombre + ' ' : ''}(C.I. ${r.recibe.ci})${r.recibe.grupo ? ' — ' + r.recibe.grupo : ''} - ${r.recibe.fecha}</div>`
        : `<div><strong>Recibe:</strong> — (Sin cédula)</div>`;

      const firmaEntregaHTML = hasEntregaCi
        ? `<div>
            ${r.sigEntrega ? `<img src="${r.sigEntrega}" style="height:55px; margin:0 auto;" />` : '<div style="height:55px;"></div>'}
            <div style="border-top:1px solid #0f172a; padding-top:4px; font-size:10px; font-weight:700;">Firma Quien Entrega<br>${r.entrega.nombre || ''} (${r.entrega.ci})</div>
          </div>`
        : `<div>
            <div style="height:55px;"></div>
            <div style="border-top:1px solid #cbd5e1; padding-top:4px; font-size:10px; color:#64748b;">Firma Quien Entrega<br>(Pendiente de cédula)</div>
          </div>`;

      const firmaRecibeHTML = hasRecibeCi
        ? `<div>
            ${r.sigRecibe ? `<img src="${r.sigRecibe}" style="height:55px; margin:0 auto;" />` : '<div style="height:55px;"></div>'}
            <div style="border-top:1px solid #0f172a; padding-top:4px; font-size:10px; font-weight:700;">Firma Quien Recibe<br>${r.recibe.nombre || ''} (${r.recibe.ci})</div>
          </div>`
        : `<div>
            <div style="height:55px;"></div>
            <div style="border-top:1px solid #cbd5e1; padding-top:4px; font-size:10px; color:#64748b;">Firma Quien Recibe<br>(Pendiente de cédula)</div>
          </div>`;

      const rowsHTML = items.map(item => {
        const st = r.checklist[item.id] || '-';
        return `
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 3px 6px; font-size: 10px;">${item.id}. ${item.name}</td>
            <td style="padding: 3px 6px; font-size: 10px; text-align:center; font-weight:bold;">${st === 'B' ? 'X' : ''}</td>
            <td style="padding: 3px 6px; font-size: 10px; text-align:center; font-weight:bold;">${st === 'R' ? 'X' : ''}</td>
            <td style="padding: 3px 6px; font-size: 10px; text-align:center; font-weight:bold;">${st === 'M' ? 'X' : ''}</td>
            <td style="padding: 3px 6px; font-size: 10px; text-align:center; font-weight:bold;">${st === 'F' ? 'X' : ''}</td>
          </tr>
        `;
      }).join('');

      document.getElementById('print-area').innerHTML = `
        <div style="font-family: Inter, sans-serif; color: #0f172a;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; border-bottom: 2px solid #0047AB; padding-bottom: 8px; margin-bottom: 10px;">
            ${cfg.logoLeftSrc ? `<img src="${cfg.logoLeftSrc}" style="width:46px; height:46px; object-fit:cover; border-radius:9999px;" />` : '<div style="width:46px;"></div>'}
            <div style="text-align:center; flex:1;">
              <h2 style="margin:0; font-size:14px; font-weight:800; color:#0047AB;">${cfg.institutionTitle}</h2>
              <p style="margin:2px 0 0; font-size:11px; font-weight:700;">ACTA DE ENTREGA Y RECEPCIÓN DE VEHÍCULO / AMBULANCIA</p>
            </div>
            ${cfg.logoRightSrc ? `<img src="${cfg.logoRightSrc}" style="width:46px; height:46px; object-fit:cover; border-radius:9999px;" />` : '<div style="width:46px;"></div>'}
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:8px; font-size:11px; margin-bottom:8px; background:#f8fafc; padding:8px; border-radius:6px; border:1px solid #cbd5e1;">
            ${entregaTexto}
            ${recibeTexto}
            <div><strong>Código:</strong> ${r.vehiculo.codigo || 'N/A'} | <strong>Unidad:</strong> ${r.vehiculo.marca} | <strong>Placas:</strong> ${r.vehiculo.placas}</div>
            <div><strong>Kilometraje:</strong> ${r.vehiculo.km} KM | <strong>Gasolina:</strong> ${r.vehiculo.gasolina}</div>
          </div>
          <table style="width:100%; border-collapse:collapse; border:1px solid #cbd5e1; margin-bottom:10px;">
            <thead>
              <tr style="background:#0047AB; color:white; font-size:10px;">
                <th style="padding:4px 6px; text-align:left;">Componente / Accesorio</th>
                <th style="padding:4px 6px; text-align:center; width:34px;">B</th>
                <th style="padding:4px 6px; text-align:center; width:34px;">R</th>
                <th style="padding:4px 6px; text-align:center; width:34px;">M</th>
                <th style="padding:4px 6px; text-align:center; width:34px;">F</th>
              </tr>
            </thead>
            <tbody>${rowsHTML}</tbody>
          </table>
          <div style="font-size:11px; margin-bottom:12px; padding:6px; border:1px solid #cbd5e1; border-radius:4px;">
            <strong>Observaciones:</strong> ${r.observaciones || 'Sin novedades.'}
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:20px; text-align:center; margin-top:16px;">
            ${firmaEntregaHTML}
            ${firmaRecibeHTML}
          </div>
        </div>
      `;
      document.getElementById('print-modal').classList.remove('hidden');
    }

    function closePrintModal() { document.getElementById('print-modal').classList.add('hidden'); }

    function downloadCurrentModalPDF() {
      const element = document.getElementById('print-area');
      const opt = {
        margin: 8,
        filename: `Acta_Vehiculo_PC_Zamora_${Date.now()}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2 },
        jsPDF: { unit: 'mm', format: 'letter', orientation: 'portrait' }
      };
      html2pdf().set(opt).from(element).save();
    }

    function deleteHistoryItem(id) {
      inspectionsHistory = inspectionsHistory.filter(r => r.id !== id);
      localStorage.setItem('zamora_pc_inspections_v1', JSON.stringify(inspectionsHistory));
      updateBadges();
      renderHistory();
    }

    function confirmClearAllHistory() {
      document.getElementById('confirm-title').textContent = '¿Vaciar todo el historial?';
      document.getElementById('confirm-msg').textContent = 'Se eliminarán todas las inspecciones guardadas en este dispositivo.';
      document.getElementById('confirm-btn-yes').onclick = () => {
        inspectionsHistory = [];
        localStorage.setItem('zamora_pc_inspections_v1', '[]');
        updateBadges();
        renderHistory();
        closeConfirmModal();
      };
      document.getElementById('confirm-modal').classList.remove('hidden');
    }

    function confirmResetForm() {
      checklistState = {};
      document.getElementById('inspection-form').reset();
      const unitBadge = document.getElementById('unit_match_badge');
      if (unitBadge) unitBadge.classList.add('hidden');
      const eBadge = document.getElementById('entrega_match_badge');
      const rBadge = document.getElementById('recibe_match_badge');
      if (eBadge) eBadge.classList.add('hidden');
      if (rBadge) rBadge.classList.add('hidden');
      clearSignature('entrega');
      clearSignature('recibe');
      const today = new Date().toISOString().split('T')[0];
      document.getElementById('entrega_fecha').value = today;
      document.getElementById('recibe_fecha').value = today;
      renderChecklist();
      updateProgress();
    }

    function closeConfirmModal() { document.getElementById('confirm-modal').classList.add('hidden'); }

    function exportBackupJSON() {
      const blob = new Blob([JSON.stringify(inspectionsHistory, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `respaldo_pc_zamora_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }

    function switchTab(tab) {
      const formView = document.getElementById('view-form');
      const histView = document.getElementById('view-history');
      if (tab === 'form') {
        formView.classList.remove('hidden');
        histView.classList.add('hidden');
      } else {
        formView.classList.add('hidden');
        histView.classList.remove('hidden');
        renderHistory();
      }
    }

    function updateBadges() {
      document.getElementById('badge-count-desk').textContent = inspectionsHistory.length;
      document.getElementById('badge-count-mob').textContent = inspectionsHistory.length;
      document.getElementById('badge-officials-desk').textContent = officialsDB.length;
      document.getElementById('badge-officials-mob').textContent = officialsDB.length;
      renderUnitsDatalist();
    }

    function showToast(msg, type = 'info') {
      const container = document.getElementById('toast-container');
      const toast = document.createElement('div');
      const bg = type === 'success' ? 'bg-emerald-600' : (type === 'error' ? 'bg-red-600' : 'bg-zamora-blue');
      toast.className = `${bg} text-white px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold pointer-events-auto`;
      toast.textContent = msg;
      container.appendChild(toast);
      setTimeout(() => toast.remove(), 3000);
    }

    document.addEventListener('DOMContentLoaded', () => {
      getUsersMap();
      applySiteConfigToDOM(getSiteConfig());
      updateSessionHeaderBadge(DEFAULT_ADMIN_OFFICIAL);
      renderUnitsDatalist();
    });
