    // ====== Simple rule-based recommender (for prototype/demo only) ======
    const materialSelect = document.getElementById('material');
    const massInput = document.getElementById('mass');
    const goalSelect = document.getElementById('goal');
    const targetHardness = document.getElementById('targetHardness');
    const priority = document.getElementById('priority');

    const recommendBtn = document.getElementById('recommendBtn');
    const resetBtn = document.getElementById('resetBtn');
    const recommendationDiv = document.getElementById('recommendation');
    const statusSpan = document.getElementById('status');
    const estTime = document.getElementById('estTime');
    const estCost = document.getElementById('estCost');
    const estQuality = document.getElementById('estQuality');
    const ovenChip = document.getElementById('ovenChip');
    const configA = document.getElementById('configA');

    function clearAll() {
      recommendationDiv.textContent = 'Nenhuma recomendação gerada ainda.';
      statusSpan.textContent = 'Aguardando parâmetros';
      estTime.textContent = '—';
      estCost.textContent = '—';
      estQuality.textContent = '—';
      ovenChip.textContent = '—';
      configA.value = '';
    }

    function estimateByMass(mass) {
      if (mass < 0.5) return { soakFactor: 1, timeAdj: 0 };
      if (mass < 5) return { soakFactor: 1.3, timeAdj: 20 };
      if (mass < 50) return { soakFactor: 1.6, timeAdj: 60 };
      return { soakFactor: 2.2, timeAdj: 180 };
    }

    function recommend() {
      const mat = materialSelect.value;
      const mass = Math.max(0.01, parseFloat(massInput.value) || 1);
      const goal = goalSelect.value;
      const hardness = parseFloat(targetHardness.value) || null;
      const pr = priority.value;

      let base = { austenitize: 920, soakMinutes: 30, quench: 'oil', temper: 200, notes: [] };
      if (mat === '1020') { base = { austenitize: 830, soakMinutes: 20, quench: 'air', temper: 200, notes: ['Baixa liga — foco em alivio de tensões'] }; }
      if (mat === '1045') { base = { austenitize: 840, soakMinutes: 30, quench: 'oil', temper: 200, notes: ['Aço médio — bom para aumentar dureza'] }; }
      if (mat === '4140') { base = { austenitize: 860, soakMinutes: 45, quench: 'oil', temper: 220, notes: ['Aço liga — recomenda acabamento e revenido controlado'] }; }
      if (mat === 'stainless') { base = { austenitize: 1050, soakMinutes: 20, quench: 'air', temper: 0, notes: ['Aço inoxidável — tratamento específico, considerar solução e envelhecimento'] }; }
      if (mat === 'custom') { base = { austenitize: 900, soakMinutes: 30, quench: 'consulta', temper: 200, notes: ['Material personalizado — recomendação genérica'] }; }

      if (goal === 'increase_hardness') { base.soakMinutes *= 1.2; base.quench = 'oil'; base.notes.push('Foco em martensita — confirmar transformacao com curva TTT'); }
      if (goal === 'relieve_stress') { base.soakMinutes *= 0.8; base.quench = 'air'; base.temper = 180; base.notes.push('Alívio de tensões — baixa velocidade de resfriamento'); }
      if (goal === 'improve_toughness') { base.soakMinutes *= 1.1; base.temper = Math.max(180, base.temper - 40); base.notes.push('Temperado controlado para tenacidade'); }
      if (goal === 'surface_treatment') { base.austenitize = null; base.soakMinutes = null; base.quench = 'N/A'; base.notes.push('Considerar cementacao/nitretação conforme especificação'); }

      const massAdj = estimateByMass(mass);
      if (base.soakMinutes) base.soakMinutes = Math.round(base.soakMinutes * massAdj.soakFactor);

      let timeEstimate = (base.soakMinutes || 30) + 60 + massAdj.timeAdj;
      let costScore = 50;
      let qualityScore = 70;
      if (pr === 'cost') { costScore -= 15; qualityScore -= 10; }
      if (pr === 'lead_time') { timeEstimate *= 0.8; costScore += 10; }
      if (pr === 'performance') { qualityScore += 15; costScore += 10; }

      let ovenSuggestion = 'Forno a Gás';
      if (mass > 100 || base.quench === 'vácuo') ovenSuggestion = 'Forno a Vácuo';
      if (base.quench === 'consulta') ovenSuggestion = 'Especializado — consultar engenharia de processo';

      let lines = [];
      lines.push(`<strong>Material:</strong> ${materialSelect.options[materialSelect.selectedIndex].text}`);
      lines.push(`<strong>Massa aprox.:</strong> ${mass} kg`);
      if (base.austenitize) lines.push(`<strong>Temperatura de Austenitização:</strong> ${base.austenitize} °C`);
      if (base.soakMinutes) lines.push(`<strong>Tempo de soak:</strong> ${base.soakMinutes} min`);
      lines.push(`<strong>Tempero/Resfriamento:</strong> ${base.quench}`);
      if (base.temper) lines.push(`<strong>Revenido sugerido:</strong> ${base.temper} °C`);
      if (hardness) lines.push(`<strong>Dureza alvo:</strong> ${hardness} HRC (validar em ensaio)`);
      if (base.notes.length) lines.push(`<strong>Observações:</strong> ${base.notes.join('; ')}`);

      recommendationDiv.innerHTML = lines.join('<br>');
      configA.value = recommendationDiv.innerText;
      statusSpan.textContent = 'Recomendação gerada';
      estTime.textContent = Math.round(timeEstimate) + ' min';
      estCost.textContent = costScore + ' / 100';
      estQuality.textContent = qualityScore + ' / 100';
      ovenChip.textContent = ovenSuggestion;

      const dots = document.querySelectorAll('.timeline .dot');
      dots.forEach((d, i) => d.style.background = (i < 4 ? 'linear-gradient(90deg,var(--accent),var(--accent-2))' : 'var(--accent)'));
    }

    recommendBtn.addEventListener('click', recommend);
    resetBtn.addEventListener('click', () => {
      materialSelect.selectedIndex = 0;
      massInput.value = '2';
      targetHardness.value = '';
      priority.selectedIndex = 0;
      goalSelect.selectedIndex = 0;
      clearAll();
    });

    document.getElementById('compareBtn').addEventListener('click', () => {
      const a = configA.value.trim();
      const b = document.getElementById('configB').value.trim();
      const out = document.getElementById('compareResult');
      if (!a || !b) {
        out.textContent = 'Ambas as configurações devem estar preenchidas para comparar.';
        return;
      }
      const aLines = a.split('\n').map(s => s.trim());
      const bLines = b.split('\n').map(s => s.trim());
      const onlyA = aLines.filter(l => !bLines.includes(l));
      const onlyB = bLines.filter(l => !aLines.includes(l));
      out.innerHTML = `<div><strong>Diferenças:</strong></div><div style="margin-top:8px"><strong>Somente A:</strong><br>${onlyA.join('<br>') || '—'}</div><div style="margin-top:8px"><strong>Somente B:</strong><br>${onlyB.join('<br>') || '—'}</div>`;
    });

    document.getElementById('clearCompare').addEventListener('click', () => {
      document.getElementById('configB').value = '';
      document.getElementById('compareResult').textContent = '';
    });

    document.getElementById('printBtn').addEventListener('click', () => {
      window.print();
    });

    // Sidebar toggle
    const sidebar = document.getElementById('sidebar');
    const toggleBtn = document.getElementById('toggleBtn');

    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('retraido');
      
      // Em mobile, adiciona classe 'active' para mostrar/esconder
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle('active');
      }
    });

    // Fecha sidebar automaticamente em mobile quando clicar em um link
    if (window.innerWidth <= 768) {
      const menuLinks = document.querySelectorAll('.menu a');
      menuLinks.forEach(link => {
        link.addEventListener('click', () => {
          sidebar.classList.remove('active');
        });
      });
    }

    clearAll();