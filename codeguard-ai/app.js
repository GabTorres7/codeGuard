/* ================================================
   CodeGuard AI - Main Application
   ================================================ */

(function () {
    'use strict';

    // State
    let currentPage = 'dashboard';
    let currentMR = null;
    let currentTab = 'overview';

    // DOM References
    const pageContent = document.getElementById('pageContent');
    const modalOverlay = document.getElementById('modalOverlay');
    const modalClose = document.getElementById('modalClose');
    const modalBody = document.getElementById('modalBody');
    const modalTitle = document.getElementById('modalTitle');
    const modalSubtitle = document.getElementById('modalSubtitle');
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    const searchInput = document.getElementById('searchInput');

    // ================================================
    // Navigation
    // ================================================
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            if (page === currentPage) return;
            currentPage = page;
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            renderPage();
            // Close sidebar on mobile
            sidebar.classList.remove('open');
        });
    });

    menuToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
    });

    modalClose.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) closeModal();
    });

    // Tabs
    document.querySelectorAll('.modal-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            currentTab = tab.dataset.tab;
            document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderTabContent();
        });
    });

    // Search
    searchInput.addEventListener('input', (e) => {
        if (currentPage === 'dashboard' || currentPage === 'merge-requests') {
            renderPage(e.target.value.toLowerCase());
        }
    });

    // ================================================
    // Page Rendering
    // ================================================
    function renderPage(searchQuery) {
        const renderers = {
            dashboard: () => renderDashboard(searchQuery),
            'merge-requests': () => renderMergeRequests(searchQuery),
            rules: renderRulesPage,
            settings: renderSettingsPage,
        };
        pageContent.style.animation = 'none';
        pageContent.offsetHeight; // trigger reflow
        pageContent.style.animation = 'fadeIn 0.3s ease';
        (renderers[currentPage] || renderers.dashboard)();
    }

    // ================================================
    // Dashboard
    // ================================================
    function renderDashboard(searchQuery) {
        const metrics = AnalysisEngine.getMetrics(MERGE_REQUESTS);
        const filteredMRs = searchQuery
            ? MERGE_REQUESTS.filter(mr => mr.title.toLowerCase().includes(searchQuery) || mr.branch.toLowerCase().includes(searchQuery))
            : MERGE_REQUESTS;

        pageContent.innerHTML = `
            <h1 class="page-title">Dashboard</h1>
            <p class="page-subtitle">Visão geral das análises de merge requests da equipe Starian</p>
            
            <!-- Metrics -->
            <div class="metrics-grid">
                <div class="metric-card stagger-in" style="animation-delay: 0s">
                    <div class="metric-card-header">
                        <div class="metric-icon purple">📋</div>
                        <span class="metric-trend up">↑ 12%</span>
                    </div>
                    <div class="metric-value">${metrics.pending}</div>
                    <div class="metric-label">MRs Pendentes</div>
                </div>
                <div class="metric-card stagger-in" style="animation-delay: 0.1s">
                    <div class="metric-card-header">
                        <div class="metric-icon green">✓</div>
                        <span class="metric-trend up">↑ 8%</span>
                    </div>
                    <div class="metric-value">${metrics.approved}</div>
                    <div class="metric-label">Aprovados / Merged</div>
                </div>
                <div class="metric-card stagger-in" style="animation-delay: 0.2s">
                    <div class="metric-card-header">
                        <div class="metric-icon red">⚠</div>
                        <span class="metric-trend down">↑ 3%</span>
                    </div>
                    <div class="metric-value">${metrics.withIssues}</div>
                    <div class="metric-label">Com Problemas</div>
                </div>
                <div class="metric-card stagger-in" style="animation-delay: 0.3s">
                    <div class="metric-card-header">
                        <div class="metric-icon yellow">⭐</div>
                    </div>
                    <div class="metric-value">${metrics.avgScore}<span style="font-size:1rem;color:var(--text-tertiary)">/100</span></div>
                    <div class="metric-label">Score Médio IA</div>
                </div>
            </div>

            <!-- Charts + Activity -->
            <div class="dashboard-grid">
                <div class="card stagger-in" style="animation-delay: 0.35s">
                    <div class="card-header">
                        <span class="card-title">Atividade Semanal</span>
                        <span class="card-badge">Últimos 7 dias</span>
                    </div>
                    <div class="card-body">
                        <div class="chart-container">
                            ${CHART_DATA.map(d => `
                                <div class="chart-bar-group">
                                    <div class="chart-bar" style="height: ${(d.value / 24) * 170}px" data-value="${d.value}"></div>
                                    <span class="chart-label">${d.label}</span>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="card stagger-in" style="animation-delay: 0.45s">
                    <div class="card-header">
                        <span class="card-title">Atividade Recente</span>
                    </div>
                    <div class="card-body">
                        <div class="activity-list">
                            ${RECENT_ACTIVITY.map(a => `
                                <div class="activity-item">
                                    <div class="activity-dot ${a.type}"></div>
                                    <div class="activity-info">
                                        <div class="activity-text">${a.text}</div>
                                        <div class="activity-time">${a.time}</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            </div>

            <!-- MR Table -->
            <div class="card stagger-in" style="animation-delay: 0.55s">
                <div class="card-header">
                    <span class="card-title">Merge Requests Recentes</span>
                    <span class="card-badge">${filteredMRs.length} total</span>
                </div>
                <div class="mr-table-container">
                    ${renderMRTable(filteredMRs)}
                </div>
            </div>
        `;

        attachTableListeners();
    }

    // ================================================
    // Merge Requests List
    // ================================================
    function renderMergeRequests(searchQuery) {
        const filteredMRs = searchQuery
            ? MERGE_REQUESTS.filter(mr => mr.title.toLowerCase().includes(searchQuery) || mr.branch.toLowerCase().includes(searchQuery) || mr.author.name.toLowerCase().includes(searchQuery))
            : MERGE_REQUESTS;

        pageContent.innerHTML = `
            <h1 class="page-title">Merge Requests</h1>
            <p class="page-subtitle">Todos os merge requests do projeto com análise detalhada da IA</p>
            
            <div class="card">
                <div class="card-header">
                    <span class="card-title">Todos os MRs</span>
                    <span class="card-badge">${filteredMRs.length} encontrados</span>
                </div>
                <div class="mr-table-container">
                    ${renderMRTable(filteredMRs)}
                </div>
            </div>
        `;

        attachTableListeners();
    }

    // ================================================
    // MR Table Component
    // ================================================
    function renderMRTable(mrs) {
        if (mrs.length === 0) {
            return `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <h3>Nenhum merge request encontrado</h3>
                    <p>Tente uma busca diferente</p>
                </div>
            `;
        }

        return `
            <table class="mr-table">
                <thead>
                    <tr>
                        <th>Merge Request</th>
                        <th>Autor</th>
                        <th>Status IA</th>
                        <th>Score</th>
                        <th>Alterações</th>
                        <th>Tempo</th>
                    </tr>
                </thead>
                <tbody>
                    ${mrs.map(mr => {
            const status = AnalysisEngine.getStatusInfo(mr.status);
            const scoreGrade = mr.aiScore !== null ? AnalysisEngine.getScoreGrade(mr.aiScore) : null;
            return `
                            <tr data-mr-id="${mr.id}">
                                <td>
                                    <div class="mr-title-cell">
                                        <span class="mr-title">${mr.title}</span>
                                        <span class="mr-branch">${mr.branch} → ${mr.targetBranch}</span>
                                    </div>
                                </td>
                                <td>
                                    <div class="mr-author">
                                        <div class="mr-author-avatar" style="background:${mr.author.color}">${mr.author.initials}</div>
                                        <span>${mr.author.name}</span>
                                    </div>
                                </td>
                                <td>
                                    <span class="badge ${status.class}">${status.icon} ${status.label}</span>
                                </td>
                                <td>
                                    ${mr.aiScore !== null ? `
                                        <div class="score-pill">
                                            <div class="score-ring ${scoreGrade.class}">${mr.aiScore}</div>
                                        </div>
                                    ` : `
                                        <div class="analyzing-indicator">
                                            <div class="analyzing-dots"><span></span><span></span><span></span></div>
                                            Analisando
                                        </div>
                                    `}
                                </td>
                                <td>
                                    <span style="color:var(--accent-success)">+${mr.additions}</span>
                                    <span style="color:var(--text-tertiary)">/</span>
                                    <span style="color:var(--accent-danger)">-${mr.deletions}</span>
                                </td>
                                <td style="color:var(--text-secondary);white-space:nowrap">${AnalysisEngine.timeAgo(mr.createdAt)}</td>
                            </tr>
                        `;
        }).join('')}
                </tbody>
            </table>
        `;
    }

    function attachTableListeners() {
        document.querySelectorAll('.mr-table tbody tr').forEach(row => {
            row.addEventListener('click', () => {
                const mrId = parseInt(row.dataset.mrId);
                openMRDetail(mrId);
            });
        });
    }

    // ================================================
    // MR Detail Modal
    // ================================================
    function openMRDetail(mrId) {
        currentMR = MERGE_REQUESTS.find(m => m.id === mrId);
        if (!currentMR) return;

        currentTab = 'overview';
        document.querySelectorAll('.modal-tab').forEach(t => t.classList.remove('active'));
        document.querySelector('.modal-tab[data-tab="overview"]').classList.add('active');

        modalTitle.textContent = currentMR.title;
        modalSubtitle.textContent = `${currentMR.branch} → ${currentMR.targetBranch}`;

        renderTabContent();
        modalOverlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        modalOverlay.classList.remove('active');
        document.body.style.overflow = '';
        currentMR = null;
    }

    // ================================================
    // Tab Content
    // ================================================
    function renderTabContent() {
        if (!currentMR) return;
        const renderers = {
            overview: renderOverviewTab,
            analysis: renderAnalysisTab,
            diff: renderDiffTab,
            rules: renderRulesTab,
        };
        (renderers[currentTab] || renderers.overview)();
    }

    // Overview Tab
    function renderOverviewTab() {
        const mr = currentMR;
        const status = AnalysisEngine.getStatusInfo(mr.status);

        modalBody.innerHTML = `
            <div class="overview-grid">
                <div class="overview-item">
                    <span class="overview-label">Autor</span>
                    <div class="mr-author" style="margin-top:4px">
                        <div class="mr-author-avatar" style="background:${mr.author.color}">${mr.author.initials}</div>
                        <span class="overview-value">${mr.author.name}</span>
                    </div>
                </div>
                <div class="overview-item">
                    <span class="overview-label">Status</span>
                    <span class="badge ${status.class}" style="margin-top:4px">${status.icon} ${status.label}</span>
                </div>
                <div class="overview-item">
                    <span class="overview-label">Branch</span>
                    <span class="overview-value" style="font-family:'JetBrains Mono',monospace;font-size:0.85rem">${mr.branch} → ${mr.targetBranch}</span>
                </div>
                <div class="overview-item">
                    <span class="overview-label">Criado em</span>
                    <span class="overview-value">${new Date(mr.createdAt).toLocaleString('pt-BR')}</span>
                </div>
                <div class="overview-item" style="grid-column:1/-1">
                    <span class="overview-label">Descrição</span>
                    <span class="overview-value">${mr.description}</span>
                </div>
            </div>
            
            <div class="overview-stats">
                <div class="overview-stat">
                    <div class="overview-stat-value green">+${mr.additions}</div>
                    <div class="overview-stat-label">Adições</div>
                </div>
                <div class="overview-stat">
                    <div class="overview-stat-value red">-${mr.deletions}</div>
                    <div class="overview-stat-label">Remoções</div>
                </div>
                <div class="overview-stat">
                    <div class="overview-stat-value blue">${mr.filesChanged}</div>
                    <div class="overview-stat-label">Arquivos</div>
                </div>
            </div>
            
            ${mr.files && mr.files.length > 0 ? `
                <h3 style="margin-top:24px;margin-bottom:12px;font-size:1rem;font-weight:700">Arquivos Alterados</h3>
                ${mr.files.map(f => `
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 14px;background:var(--bg-tertiary);border-radius:var(--radius-sm);margin-bottom:4px;font-family:'JetBrains Mono',monospace;font-size:0.82rem">
                        <span>📄 ${f.name}</span>
                        <span>
                            <span style="color:var(--accent-success)">+${f.additions}</span>
                            <span style="color:var(--text-tertiary)"> / </span>
                            <span style="color:var(--accent-danger)">-${f.deletions}</span>
                        </span>
                    </div>
                `).join('')}
            ` : ''}
        `;
    }

    // Analysis Tab
    function renderAnalysisTab() {
        const mr = currentMR;

        if (mr.aiScore === null) {
            modalBody.innerHTML = `
                <div class="empty-state">
                    <div class="analyzing-indicator" style="font-size:1rem;padding:12px 24px;margin-bottom:16px">
                        <div class="analyzing-dots"><span></span><span></span><span></span></div>
                        Análise em andamento
                    </div>
                    <h3>A IA está analisando este merge request</h3>
                    <p>Isso geralmente leva de 30 segundos a 2 minutos</p>
                </div>
            `;
            return;
        }

        const grade = AnalysisEngine.getScoreGrade(mr.aiScore);

        modalBody.innerHTML = `
            <!-- Score -->
            <div class="analysis-score-section">
                <div class="score-circle" style="--score-color:${grade.color};--score-pct:${mr.aiScore};color:${grade.color}">
                    ${mr.aiScore}
                </div>
                <div class="score-details">
                    <div class="score-title">${grade.label}</div>
                    <div class="score-description">${grade.description}</div>
                </div>
            </div>

            <!-- Categories -->
            <div class="analysis-categories">
                ${Object.entries(mr.analysisCategories).map(([key, score]) => `
                    <div class="category-card">
                        <div class="category-header">
                            <span class="category-name">${AnalysisEngine.getCategoryLabel(key)}</span>
                            <span class="category-score" style="color:${AnalysisEngine.getCategoryColor(score)}">${score}/100</span>
                        </div>
                        <div class="category-bar">
                            <div class="category-bar-fill" style="width:${score}%;background:${AnalysisEngine.getCategoryColor(score)}"></div>
                        </div>
                    </div>
                `).join('')}
            </div>

            <!-- Issues -->
            ${mr.issues.length > 0 ? `
                <div class="issues-section">
                    <h3>${AnalysisEngine.getSeverityIcon('critical')} Issues Encontradas (${mr.issues.length})</h3>
                    ${mr.issues.map(issue => `
                        <div class="issue-card ${issue.severity}">
                            <div class="issue-header">
                                <span class="issue-title">${issue.title}</span>
                                <span class="issue-severity ${issue.severity}">${issue.severity.toUpperCase()}</span>
                            </div>
                            <div class="issue-file">${issue.file}</div>
                            <div class="issue-description">${issue.description}</div>
                            ${issue.suggestion ? `
                                <div class="issue-suggestion">
                                    <strong>💡 Sugestão da IA</strong>
                                    ${issue.suggestion}
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            ` : `
                <div class="empty-state" style="padding:30px">
                    <h3>Nenhuma issue encontrada! 🎉</h3>
                    <p>O código atende a todos os padrões de qualidade.</p>
                </div>
            `}
        `;

        // Animate bars
        setTimeout(() => {
            document.querySelectorAll('.category-bar-fill').forEach(bar => {
                bar.style.width = bar.style.width; // trigger animation
            });
        }, 100);
    }

    // Diff Tab
    function renderDiffTab() {
        const mr = currentMR;

        if (!mr.diff || mr.diff.length === 0) {
            modalBody.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                    <h3>Diff não disponível</h3>
                    <p>O diff detalhado ainda não foi carregado para este MR.</p>
                </div>
            `;
            return;
        }

        modalBody.innerHTML = mr.diff.map(file => {
            const addedCount = file.lines.filter(l => l.type === 'added').length;
            const removedCount = file.lines.filter(l => l.type === 'removed').length;

            let linesHtml = '';
            file.lines.forEach(line => {
                linesHtml += `
                    <div class="diff-line ${line.type}">
                        <span class="diff-line-number">${line.num}</span>
                        <span class="diff-line-content">${escapeHtml(line.content)}</span>
                    </div>
                `;
                // Check for annotations after this line
                if (file.annotations) {
                    const annotation = file.annotations.find(a => a.afterLine === line.num);
                    if (annotation) {
                        const annotClass = annotation.type === 'danger' ? 'danger-annotation' : annotation.type === 'warning' ? 'warning-annotation' : '';
                        linesHtml += `
                            <div class="diff-annotation ${annotClass}">
                                <div class="diff-annotation-icon">IA</div>
                                <div class="diff-annotation-text">${annotation.text}</div>
                            </div>
                        `;
                    }
                }
            });

            return `
                <div class="diff-file">
                    <div class="diff-file-header">
                        <span class="diff-file-icon">📄</span>
                        <span>${file.file}</span>
                        <div class="diff-file-stats">
                            <span class="added">+${addedCount}</span>
                            <span class="removed">-${removedCount}</span>
                        </div>
                    </div>
                    <div class="diff-content">
                        ${linesHtml}
                    </div>
                </div>
            `;
        }).join('');
    }

    // Rules Tab
    function renderRulesTab() {
        const mr = currentMR;

        if (!mr.rules || mr.rules.length === 0) {
            modalBody.innerHTML = `
                <div class="empty-state">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                    <h3>Verificação de regras pendente</h3>
                    <p>As regras serão verificadas quando a análise for concluída.</p>
                </div>
            `;
            return;
        }

        const counts = AnalysisEngine.countRules(mr.rules);

        const statusIcons = {
            pass: '✓',
            fail: '✗',
            warn: '⚠',
        };

        modalBody.innerHTML = `
            <div class="rules-summary">
                <div class="rules-summary-item">
                    <div class="rules-summary-value" style="color:var(--accent-success)">${counts.pass}</div>
                    <div class="rules-summary-label">Aprovadas</div>
                </div>
                <div class="rules-summary-item">
                    <div class="rules-summary-value" style="color:var(--accent-danger)">${counts.fail}</div>
                    <div class="rules-summary-label">Reprovadas</div>
                </div>
                <div class="rules-summary-item">
                    <div class="rules-summary-value" style="color:var(--accent-warning)">${counts.warn}</div>
                    <div class="rules-summary-label">Atenção</div>
                </div>
            </div>

            ${mr.rules.map(rule => `
                <div class="rule-item">
                    <div class="rule-status-icon ${rule.status}">${statusIcons[rule.status]}</div>
                    <div class="rule-info">
                        <div class="rule-name">${rule.name}</div>
                        <div class="rule-desc">${rule.desc}</div>
                    </div>
                </div>
            `).join('')}
        `;
    }

    // ================================================
    // Rules Page
    // ================================================
    function renderRulesPage() {
        pageContent.innerHTML = `
            <h1 class="page-title">Regras de Negócio</h1>
            <p class="page-subtitle">Configure as regras que a IA deve verificar em cada merge request</p>

            <div class="rules-page-grid">
                ${CONFIGURABLE_RULES.map((rule, i) => `
                    <div class="rule-config-card stagger-in" style="animation-delay: ${i * 0.06}s">
                        <div class="rule-config-header">
                            <span class="rule-config-title">${rule.name}</span>
                            <button class="rule-toggle ${rule.active ? 'active' : ''}" data-rule-id="${rule.id}"></button>
                        </div>
                        <div class="rule-config-desc">${rule.desc}</div>
                        <div class="rule-config-severity">
                            <span class="issue-severity ${rule.severity}">${rule.severity.toUpperCase()}</span>
                            <span>${rule.active ? 'Ativa' : 'Inativa'}</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        // Toggle handlers
        document.querySelectorAll('.rule-toggle').forEach(toggle => {
            toggle.addEventListener('click', () => {
                const ruleId = parseInt(toggle.dataset.ruleId);
                const rule = CONFIGURABLE_RULES.find(r => r.id === ruleId);
                if (rule) {
                    rule.active = !rule.active;
                    toggle.classList.toggle('active');
                    const label = toggle.closest('.rule-config-card').querySelector('.rule-config-severity span:last-child');
                    label.textContent = rule.active ? 'Ativa' : 'Inativa';
                }
            });
        });
    }

    // ================================================
    // Settings Page
    // ================================================
    function renderSettingsPage() {
        pageContent.innerHTML = `
            <h1 class="page-title">Configurações</h1>
            <p class="page-subtitle">Configure as integrações e preferências da ferramenta</p>

            <div class="settings-section stagger-in" style="animation-delay: 0s">
                <h3 class="settings-section-title">🔗 Integração Git</h3>
                <div class="settings-card">
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Plataforma</h4>
                            <p>Selecione a plataforma de versionamento utilizada</p>
                        </div>
                        <select class="settings-input" style="min-width:180px">
                            <option>GitLab</option>
                            <option>GitHub</option>
                            <option>Bitbucket</option>
                            <option>Azure DevOps</option>
                        </select>
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>URL do Repositório</h4>
                            <p>URL base do seu servidor Git</p>
                        </div>
                        <input class="settings-input" type="text" placeholder="https://gitlab.starian.com.br" value="https://gitlab.starian.com.br">
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Access Token</h4>
                            <p>Token de acesso pessoal com permissão de leitura de MRs</p>
                        </div>
                        <input class="settings-input" type="password" placeholder="glpat-xxxxxxxxxxxx" value="glpat-abc123def456">
                    </div>
                </div>
            </div>

            <div class="settings-section stagger-in" style="animation-delay: 0.15s">
                <h3 class="settings-section-title">🤖 Configuração da IA</h3>
                <div class="settings-card">
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Modelo de IA</h4>
                            <p>Modelo utilizado para análise de código</p>
                        </div>
                        <select class="settings-input" style="min-width:180px">
                            <option>GPT-4o</option>
                            <option>GPT-4 Turbo</option>
                            <option>Claude 3.5 Sonnet</option>
                            <option>Gemini 2.0</option>
                        </select>
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>API Key</h4>
                            <p>Chave da API do provedor de IA</p>
                        </div>
                        <input class="settings-input" type="password" placeholder="sk-xxxxxxxxxxxx" value="sk-proj-abc123xyz">
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Análise Automática</h4>
                            <p>Analisar automaticamente novos MRs ao serem criados</p>
                        </div>
                        <button class="rule-toggle active" id="autoAnalysisToggle"></button>
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Score Mínimo para Aprovação</h4>
                            <p>MRs com score abaixo deste valor serão sinalizados</p>
                        </div>
                        <input class="settings-input" type="number" min="0" max="100" value="75" style="min-width:100px;text-align:center">
                    </div>
                </div>
            </div>

            <div class="settings-section stagger-in" style="animation-delay: 0.3s">
                <h3 class="settings-section-title">🔔 Notificações</h3>
                <div class="settings-card">
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Notificações por E-mail</h4>
                            <p>Receber análises concluídas por e-mail</p>
                        </div>
                        <button class="rule-toggle active"></button>
                    </div>
                    <div class="settings-row">
                        <div class="settings-row-info">
                            <h4>Webhook Slack/Discord</h4>
                            <p>Notificar em canal do time quando análises forem concluídas</p>
                        </div>
                        <input class="settings-input" type="text" placeholder="https://hooks.slack.com/..." value="">
                    </div>
                </div>
            </div>
        `;

        // Settings toggle handler
        const autoToggle = document.getElementById('autoAnalysisToggle');
        if (autoToggle) {
            autoToggle.addEventListener('click', () => {
                autoToggle.classList.toggle('active');
            });
        }

        document.querySelectorAll('.settings-section .rule-toggle:not(#autoAnalysisToggle)').forEach(toggle => {
            toggle.addEventListener('click', () => {
                toggle.classList.toggle('active');
            });
        });
    }

    // ================================================
    // Utilities
    // ================================================
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ================================================
    // Initialize
    // ================================================
    renderPage();

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });

})();
