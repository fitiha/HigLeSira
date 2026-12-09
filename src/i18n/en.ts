export const en = {
  // Legally important strings (disclaimer, applicability, privacy, verification, warnings)
  legal_disclaimer_title: "Legal information, not legal advice.",
  legal_disclaimer_body:
    "HigLeSira helps you find relevant articles of Ethiopia's Labour Proclamation No. 1156/2019. Always verify your specific situation with the local labour office or a qualified legal professional. The Amharic text published in the Federal Negarit Gazette is authoritative; this tool uses an English translation.",
  legal_source_line: "Law text source: {source} (downloaded {date}).",
  law_text_english_note:
    "The law text is shown in English (translation). The Amharic text of the law is authoritative.",
  am_machine_translated_notice:
    "The Amharic interface text is machine-translated and may contain errors.",

  privacy_notice_api:
    "Your Amharic and English question text is sent to Google's Gemini API to translate and generate the answer. Do not enter names, ID numbers, employer names or other identifying details.",
  privacy_notice_browser:
    "User profiles remain in browser memory only and are never stored or logged on the server.",

  banner_applies_yes: "The law applies",
  banner_applies_unclear: "Unclear, check with the labour office",
  banner_applies_no: "The law does not apply to this situation",

  gate_reason_applies:
    "Labour Proclamation No. 1156/2019 applies to employment relations based on a contract of employment between a worker and an employer.",
  gate_reason_household:
    "Article 3(2)(c) excludes contracts of personal service unless a Council of Ministers regulation covers them. Check with the local labour office.",
  gate_reason_managerial:
    "Article 3(2)(c) excludes managerial employees as defined in Article 2(10). Check your exact authority and with the labour office if unsure.",
  gate_reason_public_service:
    "Article 3(2)(e) excludes members of the Armed Forces, Police Force, public administration employees, judges, and prosecutors, who are governed by special laws.",
  gate_reason_independent_contractor:
    "Article 3(2)(b) excludes contracts for independent business or professional services where you work at your own responsibility.",
  gate_reason_trainee:
    "Article 3(2)(a) excludes contracts for the purpose of upbringing, treatment, rehabilitation, education, or training (other than formal apprentices).",
  gate_reason_religious_charitable:
    "Article 3(3)(a) allows a Council of Ministers regulation to determine applicability for religious or charitable organizations. Check with the labour office.",
  gate_reason_diplomatic:
    "Article 3(3)(b) allows a Council of Ministers regulation to determine applicability for diplomatic missions and international organizations. Check with the labour office.",
  gate_reason_unsure:
    "Applicability depends on the exact nature of the work relationship under Articles 2 and 3. Check with the local labour office.",

  verification_badge: "All {count} citations checked against the law text",
  verification_details: "{removed} removed · {nonLegal} non-legal items",
  warning_unreviewed_rules:
    "Includes rules not yet reviewed by a person.",
  warning_auto_checked_rules:
    "Includes rules checked by computer, not yet reviewed by a person.",
  warning_partly_supported_rules:
    "Includes rules marked partly supported during checks.",

  // Navigation & Theme
  nav_guide: "Guide",
  nav_law: "Law",
  nav_evaluation: "Evaluation",
  nav_about: "About",
  nav_more: "More",
  nav_menu: "Menu",
  nav_dark: "Dark",
  nav_light: "Light",
  nav_switch_to_light: "Switch to light mode",
  nav_switch_to_dark: "Switch to dark mode",
  nav_lang_en: "English",
  nav_lang_am: "አማርኛ",
  nav_lang_switch_label: "Switch interface language",

  // Home Page
  home_banner_lead: "Legal information, not legal advice.",
  home_banner_body:
    "Every claim is linked to an article of Ethiopia's Labour Proclamation No. 1156/2019 and checked against the parsed law text.",
  home_eyebrow: "Ethiopia · Labour Proclamation No. 1156/2019",
  home_title:
    "Know your Ethiopian workplace rights, linked to the exact law.",
  home_subtitle:
    "Check if Labour Proclamation No. 1156/2019 covers you, see what to do next, and read the exact article.",
  home_cta_start: "Start",
  home_cta_guide: "Start Situation Guide",
  home_cta_law: "Browse Law Explorer",
  home_cta_eval: "View Evaluation",
  home_promise_1: "Personalized to your job and situation",
  home_promise_2: "Shows the exact article of the law",
  home_promise_3: "Checks its own citations against the law text",
  home_disclaimer_short: "Legal information, not legal advice.",
  home_read_more: "Read more",
  home_card1_title: "1. Personalized Applicability",
  home_card1_body:
    "Before giving any rights summary, HigLeSira checks Articles 2 and 3 against your work type and role to see whether the Proclamation applies or if a separate regulation may exist.",
  home_card2_title: "2. Cites the Exact Article",
  home_card2_body:
    "Every key point links to a clickable article chip. Open the evidence drawer to read the exact sub-article text side by side.",
  home_card3_title: "3. Checks Its Own Citations",
  home_card3_body:
    "A deterministic verifier checks every cited article number and quote against the parsed law text and removes unsupported claims before display.",

  // Guide Wizard
  guide_eyebrow: "Situation Guide",
  guide_title: "Check your rights and obligations",
  guide_subtitle:
    "5 quick steps · Your answers stay in your browser and are not stored on the server.",
  guide_step_counter: "Step {step} of 5",
  guide_step1_title: "1. What is your role?",
  guide_role_worker: "Worker",
  guide_role_worker_desc:
    "I am an employee or job-holder checking my rights.",
  guide_role_employer: "Employer",
  guide_role_employer_desc:
    "I am an employer or manager checking legal obligations.",
  guide_step2_title: "2. What type of work is this?",
  guide_step2_help:
    "Not sure? Choose Other / Not sure at the bottom and we will check Article 2 & 3 coverage for you.",
  guide_step3_title: "3. What kind of contract do you have?",
  guide_step4_title: "4. How long has this employment lasted?",
  guide_step5_title: "5. What happened, and what is your question?",
  guide_situations_label: "Select all situations that apply",
  guide_question_label: "Your question",
  guide_question_placeholder:
    "Example: My employer dismissed me without notice after 2 years. What can I claim?",
  guide_free_text_label: "Optional extra context",
  guide_free_text_placeholder: "Any extra details (no names or IDs)...",
  guide_btn_back: "Back",
  guide_btn_next: "Next",
  guide_btn_submit: "Check Law",
  guide_btn_submitting: "Checking law…",
  guide_btn_cancel: "Cancel",
  guide_loading_msg:
    "Checking if the law applies, finding the right articles, and checking every citation…",
  guide_not_sure: "Not sure?",
  guide_details: "Details",
  privacy_notice_short:
    "Your question is sent to Google Gemini to translate and answer. Do not share names or IDs.",
  guide_err_empty_question: "Please enter a question about your situation.",
  guide_err_cancelled: "Request cancelled.",
  guide_err_generic: "Something went wrong. Please try again.",
  guide_err_rate_limit:
    "The Gemini free-tier rate limit was reached. Please wait a moment and try again.",
  guide_translate_btn: "Translate & Review",
  guide_translating_msg: "Translating your question to English…",
  guide_original_am_label: "Original Amharic question",
  guide_translated_confirm_label: "Translated question (check that it is correct)",
  guide_translated_freetext_label: "Translated extra context (check that it is correct)",
  guide_confirm_run_btn: "Confirm & Check Law",
  guide_edit_am_btn: "Edit Amharic",

  // Profile Options
  wt_regular_employee: "Regular employee (private / enterprise)",
  wt_regular_employee_hint: "Factory, shop, office, NGO, or private business worker",
  wt_household_or_private_service: "Household / domestic / private service",
  wt_household_or_private_service_hint:
    "Housemaid, nanny, home guard, family driver, gardener",
  wt_managerial_employee: "Managerial employee",
  wt_managerial_employee_hint:
    "Has authority to hire, dismiss, or set management policy",
  wt_public_or_security_service_or_judge:
    "Civil servant, police, armed force, judge/prosecutor",
  wt_public_or_security_service_or_judge_hint:
    "Governed by special public or civil service laws",
  wt_independent_contractor: "Independent contractor / self-employed",
  wt_independent_contractor_hint:
    "Provides services at own business or professional responsibility",
  wt_trainee_or_education_contract: "Trainee or education contract",
  wt_trainee_or_education_contract_hint:
    "Student/training arrangement (other than formal apprentice)",
  wt_religious_or_charitable_org: "Religious or charitable organization",
  wt_religious_or_charitable_org_hint:
    "Employed by a church, mosque, or charity",
  wt_diplomatic_or_international_org:
    "Diplomatic mission or international organization",
  wt_diplomatic_or_international_org_hint:
    "Embassy, UN agency, or international organization",
  wt_other_unsure: "Other / Not sure",
  wt_other_unsure_hint: "We will check Article 2 & 3 applicability with you",

  ct_indefinite: "Indefinite (permanent)",
  ct_fixed_term: "Fixed-term (definite period)",
  ct_task_based: "Piecework / task-based",
  ct_probation: "On probation",
  ct_unsure: "Not sure",

  ten_under_3_months: "Under 3 months",
  ten_3_to_12_months: "3 to 12 months",
  ten_1_to_5_years: "1 to 5 years",
  ten_over_5_years: "Over 5 years",

  sit_dismissed: "Dismissed / fired",
  sit_unpaid_wages: "Unpaid wages",
  sit_overtime: "Overtime / hours",
  sit_leave: "Annual / sick / special leave",
  sit_resigning: "Resigning",
  sit_pregnancy_maternity: "Pregnancy / maternity",
  sit_injury: "Workplace injury",
  sit_other: "Other / coverage check",

  // Result View
  result_switching_role: "Re-running from {role} perspective…",
  result_switch_to_employer: "View from Employer perspective",
  result_switch_to_worker: "View from Worker perspective",
  result_print_btn: "Print / Save as PDF",
  result_report_btn: "Report a problem with this answer",
  result_report_title: "Report a problem (local only — copies summary)",
  result_report_issue_label: "Issue type",
  result_report_issue_citation: "Incorrect citation",
  result_report_issue_applicability: "Wrong applicability result",
  result_report_issue_missing: "Missing important article",
  result_report_issue_other: "Other issue",
  result_report_copy: "Copy summary (no free text)",
  result_report_copied: "Copied to clipboard",
  result_summary_heading: "Summary",
  result_key_points_heading: "Key Points",
  result_checklist_heading: "Action Checklist",
  result_general_practice_badge: "General practice, not stated in the law",
  result_who_to_approach_heading: "Who to Approach",
  result_deadlines_heading: "Deadlines & Time Limits",
  result_deadline_helper_heading: "Deadline Date Helper",
  result_deadline_helper_desc:
    "Enter the event date (e.g., dismissal or claim trigger date) to calculate deadlines stated numerically in verified rules.",
  result_deadline_event_label: "Event date",
  result_deadline_see_article: "See Article {article}",
  result_no_rights_advice_note:
    "Because the Labour Proclamation may not apply here, general rights advice is withheld.",
  result_view_article_btn: "Read Art. {article}",
  result_am_machine_warning:
    "Machine translation, may contain errors. Check the article text and the English original.",
  result_show_english_btn: "Show English original",
  result_show_amharic_btn: "Show Amharic translation",
  result_field_fallback_notice:
    "This part could not be translated reliably and is shown in English.",
  result_translating_answer: "Translating answer to Amharic…",
  result_see_article: "See the article",
  result_your_answer: "Your answer",
  result_what_to_do_next: "What to do next",
  result_why_accordion: "Why ({count} articles)",
  result_checklist_accordion: "Full checklist ({count})",
  result_deadlines_accordion: "Deadlines ({count})",
  result_who_accordion: "Who to approach ({count})",
  result_checked_accordion: "How this answer was checked",
  result_role_accordion: "See the same situation as an {role}",
  result_find_more_accordion: "Find more in the law",
  result_report_accordion: "Report a problem",
  result_combined_notice: "Important notes about this answer",
  result_notice_details: "Details",
  result_save_print: "Save / Print checklist",
  result_ask_another: "Ask another question",
  result_labour_office_pointer:
    "For personal advice, contact your local labour office or a legal professional.",
  result_checked_summary:
    "{passed} citations checked against the law text ({removed} removed, {nonLegal} general practice items).",
  result_model_info: "Generated with {model}.",
  evidence_show_pdf: "Show in the official PDF",
  evidence_show_text: "Back to English text",
  law_browse_tree: "Browse by Part and Chapter",
  eval_plain_summary:
    "This page compares three ways of answering labour law questions across {n} test cases. HigLeSira (V3) checks whether the law applies first and removes any citation that does not match the law text.",
  adapt_followup_title: "Quick follow-up questions (optional)",
  adapt_followup_skip: "Skip",
  adapt_followup_yes: "Yes",
  adapt_followup_no: "No",
  adapt_followup_continue: "Continue to answer",
  adapt_source_stated: "stated by user",
  adapt_source_inferred: "inferred from answers",
  adapt_source_default: "default",
  adapt_profile_btn: "Your profile & why",
  adapt_profile_title: "Your current profile",
  adapt_why_btn: "Why am I seeing this?",
  adapt_apply_rerun: "Update & re-run",
  adapt_clear_session: "Clear my session",
  adapt_export_trace: "Export my session trace",
  adapt_reordered_notice: "Sections were reordered based on what you opened most.",
  adapt_chapter_suggestion: "Suggested from {chapter} (opened {count} times):",
  adapt_detail_inferred_notice: "Switched to detailed view after repeated expansions.",
  adapt_undo: "Undo",
  adapt_related_articles: "Related articles",
  law_tab_all: "All articles",
  law_tab_for_you: "For you",
  law_show_all_toggle: "Show all",
  law_opened_badge: "Opened",
  law_tier_recommended: "Recommended",
  law_tier_maybe: "Maybe",
  law_tier_not_relevant: "Probably not relevant",
  law_for_you_hint: "Ranked for your current session profile. Complete the Guide to personalize further.",

  // Evidence Drawer
  evidence_eyebrow: "Source Evidence · Article {article}",
  evidence_close: "Close",
  evidence_loading: "Loading article text…",
  evidence_not_found: "Article {article} not found.",
  evidence_failed: "Failed to load article.",
  evidence_open_explorer: "Open Article {article} in Law Explorer →",
  evidence_tab_text: "English text",
  evidence_tab_official: "Show in the official law",
  pdf_legend_en: "English region",
  pdf_legend_am: "Amharic region",
  pdf_legend_approx: "approximate position",
  pdf_legend_authoritative: "The Amharic text of the law is authoritative.",
  pdf_prev_page: "Prev page",
  pdf_next_page: "Next page",
  pdf_page_of: "Page {page} of {total}",
  pdf_zoom_in: "Zoom in",
  pdf_zoom_out: "Zoom out",
  pdf_zoom_reset: "Reset",
  pdf_jump_start: "Jump to start (p. {page})",
  pdf_open_full: "Open full PDF at page {page}",
  pdf_loading: "Loading official law page…",
  pdf_page_alt: "Official Federal Negarit Gazette page {page}",
  lookup_title: "Find it in the law",
  lookup_placeholder: "Search the proclamation (e.g. annual leave days, overtime)...",
  lookup_btn: "Look up",
  lookup_loading: "Searching articles…",
  lookup_empty: "No matching articles found.",
  lookup_pages_label: "p. {pages}",
  beyond_title:
    "Your question may go beyond this explanation. Here is where the law covers it",
  beyond_subtitle:
    "These pointers show the closest matching articles in the official proclamation.",

  // Law Explorer
  law_eyebrow: "Law Explorer",
  law_title: "Labour Proclamation No. 1156/2019",
  law_subtitle:
    "Browse all 193 articles by Part and Chapter, or search by keyword, meaning, or hybrid rank.",
  law_search_placeholder: "Search articles (e.g. maternity leave, notice, overtime)...",
  law_search_btn: "Search",
  law_searching: "Searching…",
  law_clear_btn: "Clear",
  law_mode_hybrid: "Hybrid",
  law_mode_bm25: "Keyword (BM25)",
  law_mode_vector: "Meaning (Vector)",
  law_browse_heading: "Browse by Part & Chapter",
  law_all_parts: "All Parts",
  law_all_chapters: "All Chapters",
  law_results_heading: "Search Results ({count})",
  law_no_results: "No matching articles found.",
  law_back_to_explorer: "← Back to Law Explorer",
  law_loading_article: "Loading article…",
  law_loading_list: "Loading articles…",

  // Evaluation Page
  eval_eyebrow: "Evaluation Dashboard",
  eval_title: "V1 vs V2 vs V3 Benchmark",
  eval_subtitle:
    "Quantitative comparison across scenarios, retrieval ablations, and verifier checks.",
  eval_small_n_note:
    "Note: Evaluation metrics and 95% confidence intervals are computed on a small scenario set (n = {n}) and should be treated as preliminary.",
  eval_scope_label: "Label Scope",
  eval_scope_all: "All labelled",
  eval_scope_checked: "AI-checked / verified",
  eval_scope_human: "Human-verified",
  eval_split_label: "Split",
  eval_split_all: "All",
  eval_split_dev: "Dev",
  eval_split_heldout: "Heldout",
  eval_empty_state:
    "Evaluation results are not available yet. Run the evaluation script to generate results.",
  eval_chart_versions: "Main Metrics by Version",
  eval_chart_ablation: "Retrieval Ablation (Recall@5 & Hit@1)",
  eval_chart_topic: "Article Hit by Topic (V3)",
  eval_scenarios_heading: "Per-Scenario Comparison",
  eval_col_id: "ID",
  eval_col_topic: "Topic",
  eval_col_question: "Question",
  eval_col_gold: "Gold",
  eval_col_v1: "V1 Hit",
  eval_col_v2: "V2 Hit",
  eval_col_v3: "V3 Hit",
  eval_viewer_heading: "Side-by-Side Answer Viewer",

  // About Page
  about_eyebrow: "About & Limitations",
  about_title: "How HigLeSira works",
  about_method_heading: "Method Summary",
  about_method_body:
    "HigLeSira combines a structured applicability gate (Articles 2 and 3), chapter-scoped hybrid search (BM25 keyword matching + Gemini text embeddings fused with Reciprocal Rank Fusion), and a deterministic citation verifier. Every claim in the final answer is checked against the parsed text of Labour Proclamation No. 1156/2019; claims whose quotes or article numbers do not verify are removed before display.",
  about_privacy_heading: "Privacy & API Usage",
  about_source_heading: "Data Source",
  about_limits_heading: "Known Limitations",
  about_limit_1_label: "English translation:",
  about_limit_1_body:
    "This tool uses the English column of the Federal Negarit Gazette. Under Ethiopian law, the Amharic text is authoritative in case of discrepancy.",
  about_limit_2_label: "Parsing may contain errors:",
  about_limit_2_body:
    "The 193 articles were extracted programmatically from the two-column PDF; original PDF kerning and spelling quirks are preserved verbatim.",
  about_limit_3_label: "Small evaluation set:",
  about_limit_3_body:
    "Current evaluation metrics and confidence intervals come from a small scenario set and should be interpreted as preliminary.",
  about_limit_4_label: "Single-reviewer rules:",
  about_limit_4_body:
    "Time-limit and checklist rules in data/rules/ carry a verification level until reviewed by a person; unreviewed and auto-checked rules are labelled in the UI.",
  about_limit_5_label: "Regulations and directives not included:",
  about_limit_5_body:
    "Council of Ministers Regulations, Ministry directives, collective agreements, and Federal Supreme Court Cassation decisions are not included.",

  // Personalized Workspace & Context Bar
  home_personas_heading: "Quick start for your situation",
  home_persona_worker: "I am a worker",
  home_persona_worker_desc:
    "Check rights on dismissal, wages, leave, or overtime",
  home_persona_employer: "I am an employer",
  home_persona_employer_desc:
    "Check legal procedures, notice periods, and obligations",
  home_persona_domestic: "Domestic / household work",
  home_persona_domestic_desc: "Check Article 2 & 3 applicability rules",
  home_workspace_heading: "Your HigLeSira Workspace",
  home_workspace_tailored: "Tailored for: {summary}",
  home_workspace_recommended: "Recommended articles for your profile",
  home_workspace_recent: "Recently opened in this session",
  home_workspace_continue_guide: "Ask about your situation",
  home_workspace_open_law: "Browse For You",
  adapt_tailored_for: "Tailored for: {summary}",
  adapt_device_mode: "View: {mode}",
} as const;

export type TranslationKey = keyof typeof en;
export type Dictionary = Record<TranslationKey, string>;
