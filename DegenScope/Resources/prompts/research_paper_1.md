## **SOLMEMES: Do SPL Token Descriptions and Symbols Have Predictive Power?** 

Bruno Rucy Carneiro Alves De Lima University of Tartu, Estonia Tartu, Estonia bruno.rucy.carneiro.alves.de.lima@ut.ee 

## **Abstract** 

Each day more than fifty thousand new memecoins are created on the Solana blockchain, primarily through the Pump.Fun launchpad. Less than one percent move on to a decentralized exchange (DEX), and an even smaller amount remain profitable after 15 minutes. Automated bots must decide, within milliseconds, which of these assets will appreciate, without the benefit of significant historical price series or any on-chain fundamentals. This trading strategy is referred to as "Sniping". This paper answers a simple twofold question: can the text that accompanies a token - its name, ticker symbol, and short description - predict early-minute price action on its own, in a way that is fast enough? We introduce the novel dataset "solmemes", that covers the first 15 minutes of trading of ∼9k Solana memecoins (minute-level price averages, trade counts, and the full token metadata). Then, we investigate whether embedding token metadata with bidirectional and unidirectional representations from transformers provides sufficient predictive power to model minutelevel price averages and obtain a positive return on out-of-sample data in a timely manner. Results show that there indeed is (modest) predictive power, and using the model as the sole decision factor for a naive trading strategy leads to positive returns on out-of-time data, while still being fast enough. This represents one of the first applications of real-time NLP to decentralized trading protocols, where traditional financial analysis might be impossible due to the absence of fundamentals or regulatory disclosure. 

Victor Henrique Cabral Pinheiro University of Tartu, Estonia Tartu, Estonia victor.pinheiro@ut.ee 

## **1 Introduction** 

Memecoins are digital financial assets, tokens, whose value is derived entirely from a cultural narrative, a meme. While stocks are tied to companies, memecoins have no underlying entity at all. Between 2024-2025 there has been a big surge in interest and adoption of these assets. Donald Trump for instance, days before swearing the oath as the 47th President of the United States, launched his own memecoin [10]. While it is hard to grasp why would one purchase an asset with no backing, it is undeniable that there is large financial interest for it, as this market is worth over 70 billion dollars [8] at the time of writing. 

Most of these assets live on the Solana [35] blockchain, where it is possible to mint them using the _pump.fun_ [12] launchpad for free. These tokens have associated metadata [26] such as a free-form name, a 3-5 character ticker, and a link to off-chain storage where their description, alongside other social media information, can be found. 

There are tens of thousands of memecoins created daily. Unlike any other asset class, they can accrue up to hundreds of thousands of market cap in a matter of seconds. Most fees in Solana come from automated trading systems [20], where attempting to buy promising tokens at launch is a popular strategy referred to as "Sniping". 

## **CCS Concepts** 

• **Information systems** → _Data mining_ ; • **Security and privacy** → _Blockchain_ . 

## **Keywords** 

memecoins, token metadata, text embeddings, machine learning, Solana, blockchain analytics 

## **ACM Reference Format:** 

Bruno Rucy Carneiro Alves De Lima and Victor Henrique Cabral Pinheiro. 2025. SOLMEMES: Do SPL Token Descriptions and Symbols Have Predictive Power?. In _2025 8th Artificial Intelligence and Cloud Computing Conference (AICCC 2025), December 20–22, 2025, Tokyo, Japan._ ACM, New York, NY, USA, 9 pages. https://doi.org/10.1145/3789982.3790023 

This work is licensed under a Creative Commons Attribution 4.0 International License. _AICCC 2025, Tokyo, Japan_ 

© 2025 Copyright held by the owner/author(s). ACM ISBN 979-8-4007-1889-2/25/12 https://doi.org/10.1145/3789982.3790023 

**Figure 1: While the top 5%(p95) memecoin launches yielded a return on investment (ROI) of 3.0 within 15 minutes, half(p50) lead to, in the best case, a median ROI of 0.5 (50% loss) over what was initially invested, as observed in our dataset.**[1] 

320 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

Bruno Rucy Carneiro Alves De Lima and Victor Henrique Cabral Pinheiro 

Once the initial supply of some token has been bought, it _graduates_ to a DEX - the equivalent of a stock exchange - where there are orders of magnitude more liquidity. Less than 2% of all tokens ever make it to this stage, and only 30%(p70) of those yield any positive return 15 minutes after launch (see Figure 1). 

Because graduation occurs with few holders and relatively little liquidity, any edge extracted from metadata can offer traders an advantage. This represents a fundamentally different prediction problem from traditional finance: decisions must be made in milliseconds, on assets with no backing or historical data, in an environment where small edges compound across thousands of automated decisions daily. The core questions we study then are the following: 

- **RQ1** : Do the textual attributes declared at creation ( _name, ticker, description_ ) contain enough signal to model returns, or are features derived from before the graduation’s price microstructure a must? 

- **RQ2** : Is the time it takes to create these embeddings small enough, with respect to the Solana blockchain, such that it would incur acceptable latency? 

While linguistic analysis is routine in equity markets [2, 32] and increasingly common for NFT valuations [37], there has been little public research on its application to assets such as memecoins, whose distinguishing functional characteristic is in their lifetime being measured. This paper contributes one of the first empirical studies focused on the Solana memecoin ecosystem. 

Our contributions are: 

- **SOLMEMES Dataset and Benchmark tasks** . In a dataset covering 8961 graduations between March and April 2025, - 

- including minute level price and trades for the first 15 minutes alongside each token’s full metadata, we provide two prediction targets: minutes 1-to-15 return on investment, and a binary “positive ROI within 15 minutes” indicator _𝑃_ 15. 

- **Data Analysis** . We explore the distribution of token launches, such as in how long do they take to graduate, and what is the relationship between the number of trades, signaling "organic" interest, and ROI. 

- **Modelling** . We model _𝑃_ 15 with three variables: the embedded token metadata, number of seconds since the token creation, and time of creation (unix epoch). We also provide the _𝑃_ 15 _[𝑎𝑑𝑗𝑢𝑠𝑡𝑒𝑑]_ indicator, which is _𝑃_ 15 minus a realistic estimate of solana fees. Ablation shows that the embedded metadata provides significant predictive power when coupled with temporal features. 

- **Methodological Innovation** . We demonstrate that NLP techniques can provide predictive power in extremely constrained environments (single-to-two-digit-millisecond decisions, without historical data), presenting a novel application of text analysis to decentralized finance protocols. 

The paper is organized as follows: Section 2 provides a brief introduction to the core topics and methods, Section 3 introduces the data and common assumptions, Section 4 presents the modelling results, Section 5 discusses the limitations and potential future work 

> 1https://github.com/brurucy/solmemes 

to address them, and Section 6 contextualizes and summarises the findings. 

## **2 Background and Related Work** 

## **2.1 Solana and** _**pump.fun**_ 

Solana is a blockchain whose functionality supersedes Bitcoin [17] and most closely resembles Ethereum [6]. Its main ethos is in it being a distributed computer, where any peer can deploy and interact with distributed applications (dApps). 

Solana is able to handle around 50-400x [25] more transactions per second than Ethereum does [4], and hence has become _de facto_ the _only_ blockchain in which significant milisecond-level highfrequency trading occurs at. 

_Pump.fun_ is a dApp that abstracts token-launching complexity by allowing any user to launch a token and an associated bonding-curve [36] to trade that token on. _Pump.swap_ [30] is another dApp that provides a decentralized exchange where users can freely swap memecoins and other cryptocurrencies. This exchange is implemented as an automated market maker program [15] where users can provide liquidity for trading pairs. 

## **2.2 Blockchain-specific Trading Challenges** 

Memecoin trading on Solana presents unique challenges absent from traditional financial markets: 

- **Irreversibility** : Solana transactions cannot be reversed. 

- **Transparency** : All trading activity is publicly visible. 

- **Permissionless Creation** : Anyone can launch tokens without regulatory oversight or disclosure requirements. 

- **Network Effects** : Success depends on viral adoption rather than fundamental value. 

- **Technical Constraints** : Block confirmation times and network congestion directly impact trading strategy viability. 

These characteristics make traditional financial prediction models inadequate, necessitating Blockchain-specific approaches that are strongly cloud and non-cloud networking aware. 

Most notably, while in traditional finance high frequency trading (HFT) trading latencies are in the order of nano-to-micro seconds, due to the inherently distributed aspect of blockchains, latencies are primarily constrained by geographical distances. 

This isn’t necessarily always the case however, as it is possible to obtain an advantage by clustering nodes in the same data centers or cloud regions, being against the ethos of being a truly decentralized and collusion-free system. 

## **2.3 Text Representations in Finance** 

Early works exploited bag-of-words to predict stock moves from headlines [32]. FastText [5] introduced subword embeddings that fit slang. BERT [9] is a standard deep learning architecture that produces 768-d and 1024-d embeddings of arbitrary text. 

We use the recent take on BERT, ModernBERT [34], alongside OpenAI’s decoder-only embeddings [19], to embed token metadata. While the original BERT was limited in context length, ModernBERT has a 16x larger context size (8192) and contains multiple improvements that stem from Large Language Model [14] (LLM)oriented architectures, such as OpenAI’s. 

321 

Do SPL Token Descriptions and Symbols Have Predictive Power? 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

We deliberately avoid specialized embedding models such as FinBERT [2], which are trained on formal financial documents (earnings calls, SEC filings). Memecoin metadata consists primarily of internet slang, emoji, and meme references e.g., "KING ELON MUSK", "wen lambo" that are absent from traditional financial vocabularies. We posit that general-purpose models trained on diverse web text are better suited to this informal, social media like content. 

While social media-specific models exist, recent work suggests that larger, and more recent, general-purpose models often outperform domain-specific alternatives on downstream tasks [23]. 

## **2.4 Hyperparameter Optimisation (HPO)** 

We use the Optuna [1] HPO framework for efficient tuning of CatBoost [21] models’ hyperparameters. We primarily selected this algorithm as it is an industry-standard tree-boosting algorithm that has a convenient interface for easily working with vector embeddings. 

Moreover, it has built-in regularization that reduces overfitting risk with our small dataset size, alongside fast inference times that are suitable for real-time trading in Solana, where any latency higher than single-digit milliseconds can impact order execution. In our experiments, CatBoost inference averaged 3ms per ‘ModernBert‘ prediction on standard hardware, well within the required latency bounds. 

## **3 The Data** 

**Table 1: Token attributes captured for up to 15 minutes post graduation. Numeric columns are initially stored as strings in on-chain accounts; we cast to native types and normalise where indicated.** 

Table 1 shows all token-level attributes that are available in the dataset, alongside examples or a description. In this example row (not contained in the original dataset), the token name is "Central African Republic Meme", and occupies the base58-encoded address: 

7oBYdEhV4GkXC19ZfgAvXpJWp2Rn9pm1Bx2cVNxFpump 

on the Solana blockchain. This memecoin was created by the president of the Central African Republic, and attained a market cap north of 300 million dollars, before losing more than 90% of its value less than one day after graduation [11, 16]. 

**Table 2: Dataset summary** 

|**ith**|**median**|**median**|**std**|**std**|
|---|---|---|---|---|
|**Minute**|**ROI**|**Trade Count**|**ROI**|**Trade Count**|
|1|0.96|257|0.39|342|
|2|0.92|204|0.55|306|
|3|0.86|171|0.67|289|
|4|0.82|152|0.76|277|
|5|0.77|127|0.82|253|
|6|0.71|105|0.92|239|
|7|0.68|97|1.06|235|
|8|0.65|80|1.04|221|
|9|0.63|71|1.08|208|
|10|0.59|63|1.11|203|
|11|0.58|56|1.17|195|
|12|0.56|52|1.28|190|
|13|0.55|46|1.30|188|
|14|0.53|47|1.39|176|



Table 2 provides a simple overview of the two available numerical variables: the mean number of trades and the ROI within a specific minute post graduation. 

|**Field**|**Type**|**Description / Example**|
|---|---|---|
|token|32-bytes|7oBYdEhV4GkXC19Zfg...|
|name|UTF-8|Central African Republic|
|||Meme|
|symbol|UTF-8|CAR(ASCII)|
|description|UTF-8|“The official meme of the|
|||Central African Republic.”|
|created_at|RFC 3339|2025-02-09 22:27:51 UTC|
|graduated_date|RFC 3339|2025-03-31 22:29:28 UTC|
|average_price_i|float|SOL price in minute_𝑖_(0–14)|
|trades_i|int|Trade count in minute_𝑖_|
|Social links|URL|Twitter, Telegram, Website,|
|||Image url|



In this section we provide a look at the approximately 9000 token graduations from _pump.fun_ to _pump.swap_ between March 21st (the launch of _pump.swap_ ) and April 20th 2025 that comprise the **SOLMEMES** dataset. The raw data was obtained by querying historical transactions through the Solana Vibe Station [31] (SVS) Solana indexing and remote procedure call provider. The metadata contents were fetched from the InterPlanetary File System [3] (IPFS) blockchain and SVS’s token metadata retrieval API. 

**Figure 2: Probability density plot of tokens that have graduated. Only 5% of all tokens that have graduated took 42 minutes or longer. Most graduated in 20 minutes or less.** 

322 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

Bruno Rucy Carneiro Alves De Lima and Victor Henrique Cabral Pinheiro 

From the first to last minute, both the median number of trades and ROI steadily decrease. While this implies that, the longer one waits, the more likely it is for a token to yield a negative return – or even perhaps to die out – the standard deviation of ROI increases substantially, implying that both larger gains and losses can occur. 

The deviation of trade counts, however, decreases as well, implying that tokens tend to stabilize past the "pump" stage. 

Figure 2 is a probability density plot that depicts where tokens that have graduated sit with respect to how much time it took them, since creation, to do so. 

The median time (dashed-and-dotted line) was 5 minutes, while the average (dashed only), 11 minutes. It is more common for a token that has graduated, to have done so relatively quickly. Only a tiny percentage of tokens ever graduate, if they have not done so within one hour. 

## **4 Modelling** 

We first define positive ROI at 15 minutes as: 

**==> picture [165 x 49] intentionally omitted <==**

## **4.1 Transaction fees and other costs** 

There are two transaction fees in Solana[28]: 

- **Compute Fee** . This is the base fee for sending any transaction through the Solana Blockchain. It is a flat 0.000005 SOL. 

- **Priority Fee** . Solana is a decentralized computer. Each transaction is an interaction with a program, and as programs differ, interacting with more complex programs is more expensive than those that are less so. This fee is a factor of the number of "compute units"[27], a measure of how much blockchain "resource" it takes to execute a program, and a user-defined multiplier. The higher the priority fee, the more likely a transaction is to land in the same block that it was first seen[27]. 

While the Compute Fee is unavoidable, it is almost free, with its equivalent value in USD being less than one tenth of a cent. The priority fee however is significant, and landing a transaction as fast as possible is of utmost importance. 

We estimate priority fees conservatively by looking at the average value of the user-defined multiplier for transactions whose priority fees are in the topmost decile[22] during high congestion times: 1700000, and multiplying it with the necessary compute units to interact with the pump.swap program: 80000, yielding 0.0002 SOL. 

The total fixed cost per transaction is then 0.000205 SOL. There are three sources of variable cost: 

- **DEX Fees** . pump.swap charges a 0.3% fee on every trade. 

- **Slippage** . We noticed that a slippage of 5% when buying at the zeroth minute and 2% when selling at the 15th minute yielded a high likelihood of landing a transaction. 

- **Transaction Landing Tip** . While the priority fee allows for increasing one’s likelihood of being included in the block that 

some blockchain node has witnessed the desired transaction, it does not account for this witnessing to occur faster. 

Solana’s Stake-weighted quality of service (Swqos)[24] feature reserves the number of transactions that can be processed at a given block in a manner that is proportional to the "importance" of the node in the network. This implies that if one submits a transaction with a high priority fee to a node that is "less" important, and there is a congestion, it is likely that another transaction with a smaller priority fee submitted to a node that is "more" important will be more likely to land. 

Transaction landing tips are fees that are paid to third-party services that guarantee routing to "more" important nodes. Taking the Temporal[29] service as a reference, the recommended tip is of 0.001 Solana. 

We can then derive the adjusted _𝑃_ 15 as: 

**==> picture [97 x 28] intentionally omitted <==**

where: 

**==> picture [239 x 25] intentionally omitted <==**

and the total cost _𝐶𝑡𝑜𝑡𝑎𝑙_ comprises: 

**==> picture [221 x 11] intentionally omitted <==**

**==> picture [232 x 37] intentionally omitted <==**

- _𝑃𝑏𝑢𝑦_ , _𝑃𝑠𝑒𝑙𝑙_ = average prices at minutes 1 and 15 

- _𝑄_ = trade quantity in SOL. We fix it to **1** Solana. 

- _𝑠𝑏𝑢𝑦_ = 0 _._ 05 (5% buy slippage) 

- _𝑠𝑠𝑒𝑙𝑙_ = 0 _._ 02 (2% sell slippage) 

- 0 _._ 003 = 0.3% DEX fee 

## **4.2 Numerical features** 

We now turn to model it with respect to the following features: 

- The embedded metadata 

- Time to graduate (in seconds) and Time of creation (Unix epoch timestamp) 

- Time of creation 

We apply no data transformations whatsoever to them. As each token’s metadata is a JSON file, we turn it to a string with the following format: "The name of the token is = {}, its symbol = {} and Description = {}". 

This string is then embedded using ModernBERT-large, 768d, and OpenAI’s 1536d text embedding 3 small model. These two embedding sets are then turned into two features. We apply Principal Component Analysis (PCA) to reduce the dimensions to 128. Around 95% of variance was retained for both sets of embeddings. 

We first investigate the relationship between the two time-based features and **ROI** . We posit that these features might be valuable as well, as memecoins often have "trends" that last a certain amount of time, therefore we posit that correlating latent vector features with time might unlock predictive power. 

Figure 3 shows the regression line, with .95 confidence interval, of the loess regression between time to graduate and **ROI** . The Mean 

323 

Do SPL Token Descriptions and Symbols Have Predictive Power? 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

of the last week, from April 14th up to and including April 19th, as an out-of-time test set, ensuring temporal integrity and a realistic scenario, where the model evaluates memecoins that were launched **later** than every single other memecoin in the training set. 

_4.3.1 Metrics._ We will evaluate the models with two sets of metrics. 

The first set is comprised of well-known machine learning metrics, with their expected interpretation: 

- **AP** . Average precision score. This score is equivalent to the area under the precision-recall curve for _𝑃_ 15. This is independent of threshold. 

- **Accuracy** , **Precision** and **Recall** for _𝑃_ 15 at the threshold 0.50. 

The second set are domain-specific metrics: 

**Figure 3: Loess regression between time to graduate and ROI** 

Relative Error ( **MRE** ) was of 0 _._ 71, with a negligible pseudo- _𝑹_[2] coefficient of 0 _._ 06 and an equally insignificant spearman’s correlation of 0 _._ 14. 

Time to graduate is a common indicator used for trading memecoins, in spite of it seemingly not being of much use. The trend isn’t constant, however, when looking at certain subsets, such as for tokens that take longer than 50 minutes to graduate, for which **MRE** was of 0 _._ 46, and correlation was a less-negligible 0 _._ 22. 

- **ROI** 15 and **ROI** _[𝑎𝑑𝑗]_ 15 as defined earlier in this section. These represent the total return on investment achieved by the trading strategy, with the adjusted version accounting for realistic transaction costs including fees, slippage, and priority payments. 

- **p** -value. Computed with permutation testing: 

**==> picture [142 x 27] intentionally omitted <==**

where _𝑁_ = 1000 permutations, ROI _𝑖_[permuted] is the ROI achieved when price outcomes are randomly shuffled, and I[·] is the indicator function. Values below 0.05 indicate statistically significant predictive power. 

- **W/L** (Win/Loss Ratio). The ratio of average profitable trade return to average losing trade magnitude: 

**==> picture [93 x 34] intentionally omitted <==**

where _𝑇_[+] = { _𝑡_ : _𝑟𝑡[𝑎𝑑𝑗] >_ 0} are profitable trades, _𝑇_[−] = { _𝑡_ : _𝑟𝑡[𝑎𝑑𝑗] <_ 0} are losing trades, and _𝑟𝑡[𝑎𝑑𝑗]_ is the adjusted return for trade _𝑡_ . 

- **W** (Win Rate). The proportion of trades that are profitable after accounting for transaction costs: 

**==> picture [62 x 22] intentionally omitted <==**

**Figure 4: Loess regression between time of creation and ROI** 

With time of creation as the independent variable, we see a similar picture. The regression on Figure 4 has a high **MRE** of 0 _._ 72, a pseudo- _𝑟_ 2 coefficient of 0 _._ 05, and a spearman’s correlation of −0 _._ 05. 

We can therefore say that these variables in isolation do not have almost any predictive power, and turn to evaluation. 

## **4.3 Evaluation** 

We stratify the data by graduation week and time of day to create overlapping train and test datasets, and then leave the last six days 

- **Trades** . The total number of trading decisions made by the model: 

**==> picture [152 x 25] intentionally omitted <==**

where _𝑛_ is the number of tokens in the test set, _𝑦_ pred _,𝑖_ is the model’s prediction for token _𝑖_ , and _𝜏_ is the decision threshold, which we fix it to 0.50. 

_4.3.2 Latency Requirements._ Inference latency is critical for memecoin trading, where Solana’s block times create narrow windows for profitable trades. We measured inference times for our trained models: 

324 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

Bruno Rucy Carneiro Alves De Lima and Victor Henrique Cabral Pinheiro 

- **Time to embed one memecoin** : 80ms for ModernBERT ran locally, and 150 ms for an OpenAI API call 

- **Catboost Inference** : 3ms 

- **End-to-end** : From 100ms with ModernBERT up to 170ms with OpenAI. 

than 0.60. The strategy of only buying tokens whose inferred indicator goes beyond that yielded an impressive **ROI** of over 1 _._ 5. While trading according to _𝑃_ 15OPENAI was also only profitable at thresholds higher than 0.4, its curve dips under the profitability line at the 0.50 threshold. 

These measurements were taken on a Macbook Pro with an M2 pro processor, and represent averages over all predictions done in the out-of-time set, which is around 900 tokens big. 

Two-digit milliseconds is too high latency for trading, however, we point out that ModernBERT’s paper [34] shows that the model, when paired with a high-end consumer-grade GPU, can embed at a speed of tens of thousands of inference tokens a second. The average size of the description that gets embedded is rarely more than 200. This implies that with accessible hardware, one could reduce the inference latency from 80ms to the microsecond scale, which is more than enough. This isn’t possible however for OpenAI’s embeddings. 

_4.3.3 Benchmarks._ We conduct three evaluations with two ablations: 

- **Baseline** . We compare two models, _𝑃_ 15BERT and _𝑃_ 15OPENAI, using both sets of embeddings, with no hyperparameter tuning whatsoever. 

- **Tuned** . Both models from the baseline evaluation are then tuned with Optuna and the respective best post-HPO models are named: _𝑃_ 15BERT[∗] and _𝑃_ 15OPENAI[∗] 

- **Embedding only** . Two new models are created using the best set of hyperparameters found, but with the two temporal features removed: _𝑃_ 15BERT[∗∗] and _𝑃_ 15OPENAI[∗∗] . 

All measurements are recorded over 5-fold cross validation, and have negligible variance. The three following figures depict the ROI obtained from buying tokens whose inferred _𝑃_ 15 indicator exceeds the threshold. Green horizontal lines indicate profitability cutoffs for, respectively, Baseline models, Tuned models with HPO, and an embedding-only ablation. 

**Figure 6: Probability cutoffs for Tuned models.** 

Figure 6 portrays a very different scenario than of Figure 5, as while in the former the inference distribution of the baseline models were quite different, with multiple values for _𝑃_ 15 ranging from 0 to 0.8, the inference threshold curves now look far more similar to each other. Notably, both _𝑃_ 15BERT[∗] and _𝑃_ 15OPENAI[∗] have multiple thresholds in which there is profitability. 

**Figure 7: Probability cutoffs for an embedding-only ablation.** 

**Figure 5: Probability cutoffs for Baseline models.** 

Figure 5 shows that on the baseline models, the the maximal threshold in which _𝑅𝑂𝐼_ 15 _[𝑎𝑑𝑗]_ is found for _𝑃_ 15BERT is slightly higher 

From Figure 7 it is possible to immediately notice that removing temporal features significantly degrades both models, with _𝑃_ 15OPENAI[∗∗] failing to attain a positive _𝑅𝑂𝐼_ 15 _[𝑎𝑑𝑗]_ at all thresholds, and _𝑃_ 15BERT[∗∗] doing so at very specific values. Moreover, all inferences from both models fell between 0.48 and 0.53. 

325 

Do SPL Token Descriptions and Symbols Have Predictive Power? 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

**Table 3: AP and threshold-specific performance metrics on the out-of-time set. Best results per column in bold.** 

|**Variant**<br>Random<br>_𝑃_15OPENAI<br>_𝑃_15BERT<br>_𝑃_15OPENAI∗<br>_𝑃_15BERT∗<br>_𝑃_15OPENAI∗∗<br>_𝑃_15BERT∗∗|**AP**<br>0.29<br>0.36<br>0.36<br>**0.37**<br>**0.37**<br>0.33<br>0.32|**Acc**<br>0.71<br>0.64<br>**0.66**<br>0.65<br>0.61<br>0.46<br>0.47|**Pr**<br>..<br>0.39<br>**0.44**<br>0.38<br>0.37<br>0.32<br>0.32|**Rec**<br>..<br>0.17<br>0.18<br>0.10<br>0.26<br>**0.59**<br>0.55|
|---|---|---|---|---|



_4.3.4 Results._ Table 3 contains the threshold-independent average precision score ( **AP** ), alongside standard classification metrics. The row in which the variant column has Random contains values that a random baseline classifier would eventually converge to. The value for **AP** is 0.29, which is the ratio of trades that have an **ROI** of 1.0 or more i.e the positive class. An accuracy of 0 _._ 71 could be obtained by simply labeling all rows as not positive. There are no baseline values for precision and recall. 

Both baseline models _𝑃_ 15OPENAI and _𝑃_ 15BERT performed significantly better than a random classifier, with the latter having the highest accuracy and precision. 

The HPO-tuned ones, while having attained a 23% improvement in **AP** over the baseline, had lower metrics than their non-tuned counterparts. The hyperparameters were tuned with **AP** as the metric to be optimised, as we deem it to be most important in this context, since we do not want to bias the model to a specific threshold, and we are most interested in true predictions. 

Both two-asterisk models show an across-the-board decrease in performance, with _𝑃_ 15BERT[∗∗] exhibiting a 15% drop in **AP** , almost relegating it to the baseline, and a 34% one in accuracy. The drop is similar for _𝑃_ 15OPENAI[∗∗] . However, both of them have a higher recall. 

While these metrics do attest that there is some compound relationship between the metadata and the temporal feature sets, domain-specific metrics are needed to verify that the features have any practical use. 

**Table 4: Metrics for each model on the out-of-time set. Best results per column in bold.** 

|**Variant**<br>_𝑃_15OPENAI<br>_𝑃_15BERT<br>_𝑃_15OPENAI∗<br>_𝑃_15BERT∗|**Trades**<br>97<br>95<br>100<br>233|_𝑹𝑶𝑰_15<br>1.11<br>**1.58**<br>1.13<br>1.18|_𝑹𝑶𝑰𝒂𝒅𝒋_<br>15<br>1.03<br>**1.46**<br>1.05<br>1.10|**p**<br>0.277<br>**0.004**<br>0.26<br>0.058|**W/L**<br>1.67<br>**2.98**<br>1.8<br>2.25|**W**<br>**0.45**<br>0.39<br>0.39<br>0.36|
|---|---|---|---|---|---|---|
|_𝑃_15OPENAI∗∗<br>_𝑃_15BERT∗∗|482<br>**565**|0.93<br>1.01|0.86<br>0.93|0.976<br>0.734|1.74<br>2.04|0.28<br>0.29|



Table 4 presents comprehensive trading performance metrics that directly address the practical viability and statistical robustness of the introduced models. 

Only _𝑃_ 15BERT achieves conventional statistical significance, **p** = 0.004, providing evidence that the text-price relationships it captures are not random noise. 

_𝑃_ 15BERT* approaches significance with **p** = 0.058, suggesting weak but noteworthy evidence of predictive power. The embeddingonly models _𝑃_ 15OPENAI** and _𝑃_ 15BERT** show no statistical significance, therefore confirming that temporal features are essential for meaningful predictions. This pattern demonstrates that text alone is insufficient, and follows common sense, in that memecoins, as memes, are ephemeral and have "themes". 

When accounting for realistic trading costs including Solana network fees, slippage, and DEX charges, model performance degrades substantially but several variants maintain profitability: 

- _𝑃_ 15BERT: ROI decreases from 1.58 to 1.46, (7.6% reduction) while retaining statistical significance 

- _𝑃_ 15BERT*: ROI decreases from 1.18 to 1.10 (6.8% reduction) across 233 trades 

- _𝑃_ 15OPENAI**: ROI decreases from 0.93 to 0.86, becoming unprofitable after transaction costs 

- _𝑃_ 15BERT**: ROI decreases from 1.01 to 0.93 (8% reduction), remaining marginally profitable 

Win/loss ratios ranging from 1.67 to 2.98 indicate favorable risk characteristics, where profitable trades generate 1.7-3× the magnitude of losing trades on average. Win rates at 29-45 are modest however, as it is expected from a predominantly unprofitable asset class (as demonstrated with Figure 1. 

The models exhibit varying trade frequencies, from conservative approaches with around 100 trades, to more aggressive strategies nearing half a thousand. We posit that _𝑃_ 15[BERT*] achieves a reasonable balance, maintaining statistical near-significance while executing 233 trades, significantly offloading the risks of a drawdown. 

We conclude the evaluation section with Figure 8. Each point represents a single prediction, with position on the x-axis showing the feature’s impact on model output (SHAP value) and color indicating the feature’s value from low (blue) to high (red). The vertical spread shows the distribution of impacts across all predictions. 

This plot shows that the most important feature are the embeddings. The embeddings show SHAP values ranging from -1.0 to +1.5, while temporal features remain within -0.5 to 0.5, showing that text does indeed correlate with price movements, at a degree that is much higher than the temporal features. 

created_at and time_since_graduation show interesting patterns that validate earlier conclusions. The former has an overall positive impact on the outcomes, that is mostly correlated with higher values. This means that more recent tokens were more likely to be profitable. The latter shows that if tokens graduate too early, they are associated with a negative outcome, while "early enough" implies a moderate impact. Tokens that take the "right" amount of time however do not seem to have much impact, if at all. 

## **5 Limitations and Future Work** 

Our findings suggest that a model consisting solely of embedded text, even when tuned, does not differ significantly from a random classifier. However, it does show a double-digit improvement over a baseline when coupled with dex-specific temporal features, such as "time since graduation" and "date of creation". 

326 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

Bruno Rucy Carneiro Alves De Lima and Victor Henrique Cabral Pinheiro 

**Figure 8: Beeswarm plot of the results of SHAP[13] analysis over** _𝑃_ 15 **BERT*.** 

We acknowledge that **SOLMEMES** is modest and highly specific, and therefore our findings might not generalize as expected. Moreover, our data comes from one specific blockchain and DEX. While Solana is by far the one with the largest liquidity and trading activity with respect to memecoins as of the time of writing, it is likely that other ecosystems such as Ethereum might differ significantly, such that little if anything could be applicable from this study. 

Another big limitation is that our modelling focuses on veryshort-horizon trading, in which only two trades per asset are ever executed, with both at most within 15 minutes of each other. 

There are multiple directions in which the work could be expanded on, such as: 

- Considering entrypoints that are later than the zeroth minute, while retaining the single exit 

- Allowing for multiple entries 

- An overview of terms and semantic terms in the dataset 

- Leveraging deep learning, as it might be better suited for "wide" problems like this. Cross-attention too would be quite interesting to experiment with, as it would allow for direct interactions between embeddings and the temporal features. 

We plan to follow up this paper with a much larger dataset, specifically covering ‘pump.fun‘, leveraging deep learning, while also providing it in a format that is amenable for Symbolic AI systems, such as Datalog[7]. 

We believe that a flavor of Datalog referred to as DatalogMTL[33], that allows for recursive reasoning with a temporal element, shows promise for real-time feature engineering of recursive features, most specifically in keeping track of unbounded trading patterns of individual traders across multiple wallets in a scalable manner. This is of special importance in this context as spotting tokens with "fabricated" volume is complex, and involves multi-hop reasoning in real time. 

DatalogMTL has already been experimented with to define and analyse Ethereum dApp definitions[18]. 

## **6 Conclusion** 

We presented the first academic investigation, and dataset, on whether the textual metadata of memecoins: name, ticker, and description, possesses predictive power for modelling minute-scale 

returns. By introducing **SOLMEMES** and benchmarking embedding based models with _𝑅𝑂𝐼_ as the target, we showed that recent transformer-based representations of text add significant value, most specifically when paired with simple DEX-specific temporal features, to indeed provide statistically-significant positive returns. 

## **Acknowledgments** 

We thank the University of Tartu for financial support and Solana Vibe Station for allowing us to use their services for free. 

## **References** 

- [1] Takuya Akiba, Shin-ichiro Sano, Toshihiko Yanase, Takeru Ohta, and Masanori Koyama. 2019. Optuna: A Next-generation Hyperparameter Optimization Framework. In _KDD_ . 2623–2631. 

- [2] Dogu Araci. 2019. FinBERT: A Pretrained Language Model for Financial Communications. In _Proceedings of the 1st Financial NLP Workshop at EMNLP_ . 

- [3] Juan Benet. 2014. IPFS–Content Addressed, Versioned, P2P File System. _arXiv preprint_ arXiv:1407.3561 (2014). 

- [4] Mirko Bez, Giacomo Fornari, and Tullio Vardanega. 2019. The scalability challenge of ethereum: An initial quantitative analysis. In _2019 IEEE International Conference on Service-Oriented System Engineering (SOSE)_ . IEEE, 167–176. 

- [5] Piotr Bojanowski, Edouard Grave, Armand Joulin, and Tomas Mikolov. 2017. Enriching Word Vectors with Subword Information. In _Transactions of the ACL_ , Vol. 5. 135–146. 

- [6] Vitalik Buterin. 2014. Ethereum: A Next-Generation Smart Contract and Decentralized Application Platform. https://ethereum.org/en/whitepaper/. Whitepaper, accessed 26 May 2025. 

- [7] Stefano Ceri, Georg Gottlob, Letizia Tanca, et al. 1989. What you always wanted to know about Datalog(and never dared to ask). _IEEE transactions on knowledge and data engineering_ 1, 1 (1989), 146–166. 

- [8] CoinGecko. 2025. _Top Meme Coins by Market Cap_ . https://www.coingecko.com/ en/categories/meme-token Accessed 26 May 2025. 

- [9] Jacob Devlin, Ming-Wei Chang, Kenton Lee, and Kristina Toutanova. 2019. Bert: Pre-training of deep bidirectional transformers for language understanding. In _Proceedings of the 2019 conference of the North American chapter of the association for computational linguistics: human language technologies, volume 1 (long and short papers)_ . 4171–4186. 

- [10] Elizabeth Howcroft, Rae Wee, and Michelle Conlin. 2025. Trump’s new meme coin soars on his first day in office, lifts other tokens. _Reuters_ (January 2025). https://www.reuters.com/technology/trumps-new-crypto-token-jumpsahead-his-inauguration-2025-01-20/ 

- [11] Cooper Inveen. 2025. Central African Republic Debuts Meme Coin ‘$CAR’ in Fund-Raising Push. _Reuters_ (February 2025). https://www.reuters.com/world/ africa/central-african-republic-debuts-meme-coin-experiment-2025-02-10/ 

- [12] Joel Khalili. 2025. Inside the Wild World of _Pump.fun_ , Solana’s Meme-Coin Factory. WIRED Magazine (online). https://www.wired.com/story/solanapump-fun-memecoins 

- [13] Scott M. Lundberg and Su-In Lee. 2017. A Unified Approach to Interpreting Model Predictions. _Advances in Neural Information Processing Systems (NeurIPS)_ 30 (2017). 

- [14] Shervin Minaee, Tomas Mikolov, Narjes Nikzad, Meysam Chenaghlu, Richard Socher, Xavier Amatriain, and Jianfeng Gao. 2024. Large Language Models: A Survey. _arXiv preprint_ arXiv:2402.06196 (2024). 

327 

Do SPL Token Descriptions and Symbols Have Predictive Power? 

AICCC 2025, December 20–22, 2025, Tokyo, Japan 

- [15] Marcello Monga. 2024. Automated Market Making and Decentralized Finance. _arXiv preprint arXiv:2407.16885_ (2024). 

- [16] Ben Munster. 2025. Central African Republic’s $CAR Memecoin Crashed 90% in One Day—Here’s Why. _Protos_ (February 2025). https://protos.com/centralafrican-republics-95-memecoin-crash-is-a-repeat-performance/ 

- [17] Satoshi Nakamoto. 2008. Bitcoin: A Peer-to-Peer Electronic Cash System. https: //bitcoin.org/bitcoin.pdf. Whitepaper, accessed 26 May 2025. 

- [18] Markus Nissl and Emanuel Sallinger. 2022. Towards Bridging Traditional and Smart Contracts with Datalog-based Languages.. In _Datalog_ . 68–82. 

- [19] OpenAI. 2025. text-embedding-3-small. https://platform.openai.com/docs/ models/text-embedding-3-small. Accessed 26 May 2025. 

- [20] Helen Partz. 2025. Stablecoin volumes surpassed Visa and Mastercard combined in 2024. _Cointelegraph_ (January 2025). https://cointelegraph.com/news/stablecoinsbeat-visa-mastercard-2024-volume 

- [21] Liudmila Prokhorenkova, Gleb Gusev, Aleksandr Vorobev, Anna Veronika Dorogush, and Andrey Gulin. 2018. CatBoost: Unbiased Boosting With Categorical Features. _Advances in Neural Information Processing Systems_ 31 (2018). First released as arXiv:1706.09516 (2017). 

- [22] Quicknode Inc. 2024. _Priority Fee Tracker_ . https://www.quicknode.com/gastracker/solana Accessed 09 Jul 2025. 

- [23] Nils Reimers and Iryna Gurevych. 2020. Making Monolingual Sentence Embeddings Multilingual using Knowledge Distillation. In _Proceedings of the 2020 Conference on Empirical Methods in Natural Language Processing_ . Association for Computational Linguistics. 

- [24] Solana Foundation. 2024. _A Guide to Stake-weighted Quality of Service on Solana_ . https://solana.com/developers/guides/advanced/stake-weighted-qos Accessed 09 Jul 2025. 

- [25] Solana Foundation. 2024. _Mainnet-Beta Performance: 2,000–5,000 TPS Sustained_ . https://explorer.solana.com Accessed 26 May 2025. 

- [26] Solana Foundation. 2024. _Metadata and Metadata Pointer Extension_ . https://solana. com/developers/courses/token-extensions/token-extensions-metadata Accessed 26 May 2025. 

- [27] Solana Foundation. 2024. _Prioritization Fee_ . https://solana.com/docs/core/fees# prioritization-fee Accessed 09 Jul 2025. 

- [28] Solana Foundation. 2024. _Transaction Fees_ . https://solana.com/docs/core/fees Accessed 09 Jul 2025. 

- [29] Temporal Inc. 2025. _Temporal Inc. Tip Docs_ . https://use.temporal.xyz/nozomi/ transaction-submission#transaction-tip Accessed 09 Jul 2025. 

- [30] The Pump Swap Team. 2025. https://swap.pump.fun. https://swap.pump.fun. Accessed 26 May 2025. 

- [31] The Solana Vibe Station Team. 2025. https://www.solanavibestation.com. https: //www.solanavibestation.com. Accessed 26 May 2025. 

- [32] Manuel R Vargas, Beatriz SLP De Lima, and Alexandre G Evsukoff. 2017. Deep learning for stock market prediction from financial news articles. In _2017 IEEE international conference on computational intelligence and virtual environments for measurement systems and applications (CIVEMSA)_ . IEEE, 60–65. 

- [33] Dingmin Wang, Bernardo Cuenca Grau, PRZEMYSŁAW A WAŁEGA, and Pan Hu. 2025. Practical reasoning in DatalogMTL. _Theory and Practice of Logic Programming_ 25, 2 (2025), 225–255. 

- [34] Benjamin Warner, Antoine Chaffin, Benjamin Clavié, Orion Weller, Oskar Hallström, Said Taghadouini, Alexis Gallagher, Raja Biswas, Faisal Ladhak, Tom Aarsen, Nathan Cooper, Griffin Adams, Jeremy Howard, and Iacopo Poli. 2024. Smarter, Better, Faster, Longer: A Modern Bidirectional Encoder for Fast, Memory Efficient, and Long Context Finetuning and Inference. arXiv:2412.13663 [cs.CL] https://arxiv.org/abs/2412.13663 

- [35] Anatoly Yakovenko. 2018. Solana: A New Architecture for a High Performance Blockchain. https://solana.com/solana-whitepaper.pdf Whitepaper. 

- [36] Michael Zargham, Jamsheed Shorish, and Krzysztof Paruch. 2019. From Curved Bonding to Configuration Spaces. _Research Institute for Cryptoeconomics Working Paper_ (2019). https://research.wu.ac.at/files/19005373/zargham_shorish_paruch. pdf 

- [37] Xi Zheng. 2022. Multimodal Learning for Improved NFT Price Prediction. In _2022 IEEE International Conference on e-Business Engineering (ICEBE)_ . 74–79. 

328 

