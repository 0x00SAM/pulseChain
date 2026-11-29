# DegenScope author dossier request

DegenScope is a real-time intelligence system (not a trading bot). It receives
Twitter/X webhooks in ~3s and uses Groq Role A/B/S classifiers to decide whether
a tweet is low-cap memecoin-actionable vs protocol/product, news, homonym, or
non-crypto — then may alert on Telegram.

We need SHORT author dossiers to inject into Groq user payloads (not system prompts).
Do NOT write influencer fluff. Shape summaries for classification.
Keep the output compact and machine-friendly so it can be copied into a local JSON
dossier later.

This prompt is for one batch of up to 10 author handles at a time. If more than 10
handles are supplied, answer only the first 10 in order.

For each handle below, return:
1. account_class: protocol_official | project_team | kol_caller | news_wire |
   exchange_wallet | retail_unknown | satire_brainrot | other(explain)
2. affiliations / products / tokens they commonly represent
3. typical_semantic_targets they post about (from:
   specific_low_cap_token | low_cap_narrative | protocol_product | major_asset |
   generic_crypto | non_crypto)
4. alert_prior for low-cap Telegram alerts: high | medium | low | abstain_bias
5. collision_notes: words/tickers they use that confuse memecoin matching
   (e.g. DCA, SEND, BYTE, infra, wallet, listing)
6. summary_text: ≤400 chars, decision-relevant only
7. evidence_basis: live_x | web | both | uncertain
8. one recent example tweet (id + exact text snippet) that illustrates their class

Handles for this batch:
JupiterExchange
salxyz
mobyagent
BinanceWallet
CGTNEurope
aeonframework
astronomer_zero
ca_poster
late_poster
launch_teaser
noise_trader
ponzibaron
