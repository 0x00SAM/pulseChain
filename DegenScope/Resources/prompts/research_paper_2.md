## Graphical Abstract 

## **Enhancing Cryptocurrency Sentiment Analysis with Multimodal Features** 

Chenghao Liu, Aniket Mahanti, Ranesh Naha, Guanghao Wang, Erwann Sbai 

## Highlights 

## **Enhancing Cryptocurrency Sentiment Analysis with Multimodal** 

## **Features** 

Chenghao Liu, Aniket Mahanti, Ranesh Naha, Guanghao Wang, Erwann Sbai 

- Research highlight 1 

- Research highlight 2 

## Enhancing Cryptocurrency Sentiment Analysis with Multimodal Features 

Chenghao Liu[a,] , Aniket Mahanti[a] , Ranesh Naha[b] , Guanghao Wang[c] , Erwann Sbai[c] 

> _aDepartment of Computer Science, The University of Auckland, Auckland, New Zealand_ 

> _bDepartment of Science, Queensland University of Technology, Brisbane, Queensland, Australia_ 

> _cDepartment of Economics, The University of Auckland, Auckland, New Zealand_ 

## **Abstract** 

As cryptocurrencies gain popularity, the digital asset marketplace becomes increasingly significant. Understanding social media signals offers valuable insights into investor sentiment and market dynamics. Prior research has predominantly focused on text-based platforms, such as Twitter[1] . However, video content remain underexplored, despite potentially containing richer emotional and contextual sentiment that is not fully captured by text alone. In this study, we present the multimodal analysis comparing TikTok and Twitter sentiment, using large language models to extract insights from both video and text data. We investigate the dynamic dependencies and spillover effects between social media sentiment and cryptocurrency market indicators. Our results reveal that TikTok’s video-based sentiment significantly 

_Email addresses:_ `cliu797@aucklanduni.ac.nz` (Chenghao Liu), `a.mahanti@auckland.ac.nz` (Aniket Mahanti), `ranesh.naha@qut.edu.au` (Ranesh Naha), `guanghao.wang@auckland.ac.nz` (Guanghao Wang), `e.sbai@auckland.ac.nz` (Erwann Sbai) 

> 1Renamed as X in July 2023; however, we continue to refer to it as Twitter due to the widespread recognition and entrenched nature of the original brand 

_August 25, 2025_ 

_Preprint submitted to Elsevier_ 

influences speculative assets and short-term market trends, while Twitter’s text-based sentiment aligns more closely with long-term dynamics. Notably, the integration of cross-platform sentiment signals improves forecasting accuracy by up to 20%. 

_Keywords:_ Large Language Models, Cryptocurrency, Sentiment, Market 

## **1. Introduction** 

Since Bitcoin’s emergence in 2008, it has pioneered a new class of digital assets, reshaping the financial landscape. By operating without traditional intermediaries, Bitcoin relies on cryptographic technology to maintain a decentralized structure free from direct governmental or central bank control. This positions cryptocurrencies as potential portfolio diversifiers, especially during economic instability, given their reduced linkage to conventional economic factors [1]. The cryptocurrency market has rapidly grown, reaching a market capitalization of $3.65 trillion by December 2024[2] , driven by both Bitcoin and specialized altcoins. Recently, the U.S. government’s creation of a strategic cryptocurrency reserve including Bitcoin, Ethereum, XRP, Solana, and Cardano has further emphasized their economic significance, boosting market optimism and price appreciation[3] . This growth coincides with increased academic interest, with cryptocurrency publications in toptier journals rising approximately 45.92% annually [2]. Additionally, global cryptocurrency adoption surpassed 617 million users by 2024[4] , highlighting 

> 2 `https://coinmarketcap.com/charts/` 

> 3 `https://www.bbc.com/news/articles/cn0jgggd7r4o` 

> 4 `https://www.statista.com/statistics/1202503/global-cryptocurrency-user-base/` 

2 

their widespread acceptance and integration into financial practices worldwide. 

In parallel with these technological and economic developments, the interplay between cryptocurrency and political narratives has become increasingly pronounced. For instance, prior to President Donald Trump second inauguration, he leveraged social media platforms to promote a meme coin known as $TRUMP, encapsulating the fusion of political messaging, digital branding, and speculative investment strategies. The coin, which rapidly ascended to become one of the top 20 cryptocurrencies by market capitalization[5] , serves as a striking example of how cultural relevance and social momentum can drive market dynamics, often overshadowing traditional financial or technological fundamentals [3, 4, 5]. Such politically driven promotions expose retail investors to heightened risks, including market volatility and speculative bubbles, potentially resulting in significant financial losses. For regulators and policymakers, understanding these trends is crucial for establishing informed regulatory frameworks that ensure market transparency, investor protection, and overall financial stability. Investors and market participants gain from recognizing the potential vulnerabilities, allowing them to implement more robust risk management strategies. 

Beyond meme coins and political endorsements, cryptocurrencies differ significantly from traditional financial assets due to their lack of intrinsic valuation metrics, such as cash flows or dividends, complicating fair-value assessments and enhancing their speculative nature [6, 7, 8, 9, 10, 11]. Given 

> 5 `https://coinmarketcap.com/currencies/official-trump/` 

3 

this uncertainty, investor sentiment is crucial in shaping cryptocurrency market behavior. Literature on sentiment’s role typically emphasizes three areas: (1) emotions, perceptions, and social trends as primary drivers of returns [12, 13, 14]; (2) social media’s influence through investor disagreements, crowd wisdom, influential figures, and echo chambers as key volatility sources [15, 16, 17]; and (3) empirical evidence from surveys, media coverage, and social analytics demonstrating sentiment’s predictive power for short-term returns and trading opportunities [18, 19, 20]. Research on cryptocurrencies specifically indicates influencer-generated content on platforms like YouTube significantly affects prices and volumes, particularly for low-cap assets, while aggregate social media activity broadly shapes market trends [21, 22, 23, 24]. Yet, gaps remain regarding how specific content features, such as sentiment, tone, and thematic focus—influence cryptocurrency market dynamics. 

Our paper is guided by the following research questions ( **RQs** ): 

1. What is the relationship between video-based sentiment from TikTok and cryptocurrency price returns and volume changes, compared to text-based sentiment from Twitter? 

2. How can integrating multimodal sentiment from TikTok with textbased sentiment from Twitter enhance the prediction of cryptocurrency market trends? 

This study makes three contributions. First, we introduce a framework for analyzing TikTok video-based sentiment compared to Twitter text-based sentiment. Second, we find that TikTok sentiment drives short-term speculation, whereas Twitter reflects long-term trends. Third, integrating these sentiments improves forecasting accuracy and clarifies how social media in- 

4 

fluences investor behavior. Our findings show combining TikTok and Twitter sentiment enhances crypto return and volume forecasts by up to 20%, with TikTok alone improving short-term Dogecoin predictions by 35%. Stablecoins respond less to sentiment due to their pegged values. TikTok and Twitter receive the most volatility shocks (1. 90%, 4. 65%), while Dogecoin strongly transmits volume spillovers (83.90%). 

Our results demonstrate that integrating TikTok and Twitter sentiment signals significantly enhances forecasting accuracy for cryptocurrency price returns and trading volumes. We find that TikTok sentiment particularly influences short-term speculative trends, while Twitter sentiment aligns better with long-term market dynamics. Additionally, Dogecoin is identified as the primary transmitter of volume spillovers, whereas stablecoins exhibit limited responsiveness to social media sentiment. 

## **2. Related Work** 

This section introduces literature on sentiment analysis methods and spillover effects in cryptocurrency markets, emphasizing the predictive role of social media sentiment and highlighting the underexplored potential of video-based platforms. 

## _2.1. Methodologies for Sentiment Analysis and Forecasting_ 

Advancements in natural language processing have significantly propelled Financial Sentiment Analysis (FSA), covering tasks at document, paragraph, sentence, and aspect levels [25, 26, 27]. Domain-specific transformers like FinBERT have enhanced FSA, yet the use of autoregressive decoders such as GPT remains underexplored, with recent studies beginning to address this 

5 

gap through approaches like zero-shot prompting [28, 29] and by integrating retrieval-augmented mechanisms [30, 31]. In parallel, multimodal methods that combine vocal, textual, and visual cues have shown promise in financial forecasting, although the vision modality is still largely underutilized despite its potential [32, 33, 34]. Despite these advances, there is a notable gap in research on how text-based and multimodal sentiment interact, particularly regarding their influence on cryptocurrency price returns and trading volumes across diverse social platforms like TikTok and Twitter. 

## _2.2. Information Spillover in Cryptocurrency Market_ 

Numerous studies document information spillover in cryptocurrency markets. Fry and Cheah [35] observed spillover from Ripple to Bitcoin, while Corbet et al. [36] and Kyriazis [37] highlighted interlinkages among Bitcoin, Ethereum, Litecoin, and Ripple, with Yi et al. [38] noting that highcapitalization cryptocurrencies tend to propagate volatility shocks. Further, Ji et al. [39] and Aslanidis et al. [40] confirmed that shocks from dominant cryptocurrencies, especially Bitcoin, serve as net transmitters of market disturbances. Social sentiment also plays a critical role, as Aste [41] and Bourghelle et al. [42] demonstrated a causal relationship between sentiment and price fluctuations. Yet, significant gaps remain in understanding how these dynamics operate across platforms like TikTok and Twitter, and in assessing the impact of non-textual, video-based sentiment on market interconnectedness. 

6 

## _2.3. Comparison with Prior Work_ 

Existing research on cryptocurrency sentiment has focused mainly on text based data from platforms such as Twitter or Reddit or on aggregated effects across social platforms, often neglecting the unique features of short form video content. Traditional approaches leverage lexicon or machine learning based sentiment analysis [43], whereas our work bridges this gap by incorporating both text based (Twitter) and video based (TikTok) sentiment signals. Unlike earlier studies that concentrate on limited time frames or single modalities, we employ multimodal large language models (mLLMs) to combine text, audio, and video features into a holistic framework. This approach captures subtleties such as tone of voice and visual cues, offering richer insights than text only analysis. mLLMs are capable of processing and combining video information such as tone of voice, facial expressions, and background visuals with traditional text data [44]. Recent studies on large language models show promise in financial sentiment analysis but rarely address the complexities of non textual data or evaluate how multiple platforms jointly affect market behavior [45, 30]. By merging multimodal TikTok sentiment with Twitter data, our method reveals platform specific dynamics, demonstrating how visually driven short form content can trigger short lived price momentum while Twitter based discussions may produce longer term signals, and thus extends sentiment analysis beyond text to better predict cryptocurrency price movements and trading volumes. 

7 

**==> picture [397 x 120] intentionally omitted <==**

**----- Start of picture text -----**<br>
Data Collectiond Sentiment  Analysisd<br>we Key<br>Data Period: 11/2021 to 3/2024 LLM : mLLM ><br>Sentiment Score Predictiond<br>Select  Cryptocurrency  Social media platform<br>Strategy data<br>| Cryptocurrency Market<br>: Spillover Analysis : :<br>hs investingoe™ Data Preprocess dt) | Correlation over time Gq Connectedness 3 | An:<br>**----- End of picture text -----**<br>


Figure 1: Workflow for Sentiment Analysis and Forecasting. 

## **3. Methodology** 

## _3.1. Data Collection_ 

The workflow pipeline Figure 1 shows the data collection process, which consists of three key components: Twitter data, TikTok data, and cryptocurrency price and volume data. These datasets are collected through Tweepy[6] , the TikTok API[7] , and Investing.com[8] , respectively. Each component captures a distinct aspect of cryptocurrency sentiment and market trends, offering a multi-dimensional perspective for analysis. Twitter captures public sentiment, TikTok focuses on influencer video content, and price data provides market activity. Following Hardle et al. [46], cryptocurrencies are classified into Gold 2.0 (BTC), Altcoins (ETH, SOL, DOG, XRP) and Stablecoins (USDC, USDT). Basic preprocessing, such as removing unnecessary elements and standardizing text, was applied to refine the Twitter datasets for sentiment analysis. 

> 6 `https://www.tweepy.org/` 

> 7 `https://github.com/Evil0ctal/Douyin_TikTok_Download_API` 

> 8 `https://www.investing.com/crypto/currencies` 

8 

**Twitter Data:** From November 8, 2021 to March 13, 2024, 519,208 public Tweets related to cryptocurrency were collected as JSON line objects using a Tweepy-based web crawler. Tweets containing keywords such as “BTC”, “$BTC”, or “Bitcoin” were automatically stored, providing a structured dataset for further analysis, with Twitter widely recognized in financial market studies [47, 48, 49]. 

**TikTok Data:** A dataset of 15,348 TikTok video posts was collected using a multi step method adapted from Cheng and Li [50]. TikTok was chosen for its popularity and influence among young audiences [51, 52]. The top 10 most-followed cryptocurrency influencers were identified (see Table 1) and their video posts retrieved via the TikTok API. From these videos, 50 unique hashtags were extracted from closed captions and the 37 most viewed were selected; only English-language videos with subtitles were retained, with transcription enhanced using Whisper [53]. 

We identified the top 10 most-followed cryptocurrency influencers on TikTok to ensure a comprehensive representation of high-engagement content. Table 1 shows these influencers’ details. We then utilized a web scraping tool based on the TikTok API to retrieve all video posts shared by these influencers, focusing on content related to cryptocurrency topics, trends, and discussions. 

**Cryptocurrency Data:** Daily closing prices (in USD) and trading volumes for the top 7 cryptocurrencies (BTC, ETH, SOL, DOG, XRP, USDC, USDT) were sourced from Investing.com. To ensure quality, only coins with at least 1,000 observations were included, representing over 90% of the mar- 

9 

Table 1: Top 10 Most-Followed Cryptocurrency Influencers on TikTok 

|**Account Name**|**Number of Followers**|
|---|---|
|crypto.lucho|2.7M|
|CryptoMasun|1.4M|
|CryptoProjects|1.3M|
|thecryptonetwork|1.0M|
|cryptosanti|914K|
|cryptorobles|886K|
|suppomancrypto|344K|
|Virtual Bacon|338K|
|thecryptohippie|288K|
|Cryptowendyo|277K|



10 

ket’s total capitalization. Notably, Bitcoin reached a new all time high in March 2024, and one representative coin from each group was used for dependency analysis and forecast modeling. 

For each group, one representative coin was chosen to conduct dependency analysis between sentiment signals and forecast modeling, providing insights into the differing dynamics across cryptocurrency categories. A data summary is presented in Table **??** . 

## _3.2. Sentiment Analysis Framework_ 

## _3.2.1. Twitter Sentiment Analysis_ 

We annotate tweet sentiment using the Meta-Llama-3-8B model [54]. Although it is the smallest in the Llama series, its performance exceeds random baselines and open source models while matching closed source alternatives. Our objective is to extract the author’s financial outlook on cryptocurrencies by adapting the task to capture expectations about market trends, as shown in Figure 2. This task simulates the target domain, presents multiple input-output examples, and predicts a sentiment score. Our preliminary study indicates that the prompt yields reasonable results but is unstable and sensitive to wording and demonstration order [55]. 

To mitigate this instability, we incorporate chain of thought reasoning [56] to guide the model in summarizing finance related arguments and recalling domain knowledge. We use temperature sampling [57] to generate multiple reasoning paths when users present conflicting arguments. Following Wang et al. (2024) [58], we adopt a sentiment scoring range from 0 to 10, where 0 indicates strong confidence in a market decline, 10 indicates strong confidence in a market rise, and 5 is neutral. The average daily sentiment inclination 

11 

score, denoted as _TSIt_ , is computed as 

**==> picture [88 x 33] intentionally omitted <==**

with _n_ representing the number of tweets on day _t_ and _Sk_ the sentiment score for the _k_ th tweet. 

**==> picture [390 x 218] intentionally omitted <==**

**----- Start of picture text -----**<br>
Please note your role as an expert in finance. Analyze the sentiment of tweets related to financial<br>and cryptocurrency markets. Rate the sentiment on a scale from 0 to 10:<br>10: Highly positive sentiment towards the crypto market. 1<br>0: Highly negative sentiment towards the crypto market.<br>5: Neutral or no clear sentiment.<br>To improve prediction stability, use  Chain-of-Thought (COT)  reasoning. Summarize the author's<br>finance-related arguments before predicting the sentiment score.<br>Input Tweet: The recent market crash has wiped out my savings. Crypto investments are too risky.<br>Reasoning:<br>3 The author mentions a market crash.<br>The author states that their savings have been wiped out.<br>The author concludes that crypto investments are too risky.<br>Sentiment Score: 1 2<br>……<br>Your Task:<br>For each tweet, follow these steps:<br>4 Summarize the key points, focusing on finance-related arguments.<br>Recall relevant financial and cryptocurrency market knowledge.<br>Predict the sentiment score based on the summarized points, using the 0 to 10 scale.<br>Input Tweet: [ Insert tweet here ]<br>5 Reasoning:[ Summarize the first key point ] [ Summarize the second key point ][ Summarize the third key point ]<br>Sentiment Score: [ Your predicted sentiment score ]<br>**----- End of picture text -----**<br>


Figure 2: Llama3 sentiment analysis prompt template 

## _3.2.2. Tiktok Data Sentiment Analysis_ 

Our process for TikTok sentiment analysis comprises two main components: the Cross Modal Alignment Module and the Answer Module. In the Cross Modal Alignment Module, a long video is segmented into non overlapping short clips by dividing the sequence of frames into chunks that fit within the MiniGPT4-Video context limit. For each clip, MiniGPT4-Video generates a concise summary that captures key visual and contextual information. 

12 

These summaries, along with any associated subtitles, are then encoded into fixed dimensional embeddings using OpenAI’s `text-embedding-3-small` model. The embeddings represent the semantic content of each clip, and together they form a comprehensive representation of the video content. The Answer Module then takes these clip embeddings along with an encoded user query to generate a final response via Llama2-chat [54], effectively linking the visual and textual cues to sentiment outcomes. Figure 3 illustrates this cross modal sentiment analysis pipeline. 

To further enhance sentiment detection, we fine tune the entire model using LoRA [59] with a high quality video sentiment analysis dataset. This fine tuning process refines the model’s ability to interpret subtle cues in video content and generate accurate sentiment responses. In addition, we incorporate the MEAD [60] benchmark dataset, which is widely used for multimodal sentiment analysis, to improve performance and ensure robustness across varied sentiment expressions. Together, these steps allow our approach to effectively capture and analyze sentiment in TikTok videos by integrating visual, audio, and textual information. 

## _3.3. Spillover Analysis_ 

After data collection and preprocessing, we analyze how social media sentiment interacts with cryptocurrency prices and volumes. We employ Word LDA for topic identification, Rolling Window Correlation for time varying relationships, and a DCC-GARCH based connectedness approach to evaluate shock transmission among variables. 

13 

**==> picture [445 x 260] intentionally omitted <==**

**----- Start of picture text -----**<br>
f\<br>, 1<br>I O:]<br>I;I<br>I¥r I<br>I]<br>I1 ‘oleae I<br>!|<br>II<br>\ i]<br>\7<br>ane<br>Speech2text<br>Emotion Recognition Visible text Speech content<br>!1Le! Positive :' 11.a------ Bitcoin … t1 11\----- “…” 11<br>Chain-of-thoughts 2<br>You are an AI model tasked with performing<br>sentiment analysis on cryptocurrency<br>market using multiple sources and think this<br>step by step …. :<br>Video data  [INSERT]<br>Text  [INSERT]<br>Audio  [INSERT]<br>LLM<br>Sentiment Score<br>Fine-tuned<br>**----- End of picture text -----**<br>


Figure 3: Cross-Modal Sentiment Analysis Pipeline for TikTok Video Data 

14 

## _3.3.1. Topic Visualization_ 

We use the LDA model [61] to cluster words and uncover patterns in TikTok and Twitter data. Text is transformed into TF-IDF features and grouped with K-means clustering to determine the optimal number of topics based on word co-occurrence [62]. This reveals differences in topic prevalence and sentiment expression across platforms. 

## _3.3.2. Rolling Window Correlation_ 

A sliding window technique is applied to compute time varying correlations between cryptocurrency prices, volumes, and sentiment data [63, 64]. By using window sizes of 7, 14, 32, 64, 128, and 256 days with a one day step, we capture both short term and long term trends, balancing local details with overall patterns. 

## _3.3.3. DCC-GARCH Based Connectedness Approach_ 

This method models time varying conditional variances and covariances, eliminating the need for fixed window sizes [65]. We begin with a generalized forecast error variance decomposition (GFEVD) to measure how much each variable influences others [66]. Directional connectedness measures (TO and FROM) are computed to assess shock transmission, and their difference indicates whether a variable is a net transmitter or receiver. Finally, the Total Connectedness Index (TCI) represents the overall contribution of each variable’s forecast error variance. 

## _3.4. Prediction Task_ 

Integrating sentiment data from Twitter and TikTok into forecasting models captures market sentiment dynamics and their impact on cryptocur- 

15 

rency movements [67, 68, 69]. Our objective is to evaluate the effectiveness of this sentiment data in predicting cryptocurrency price returns and volume changes over various forecast horizons. Price return measures the relative change in price over a period, while volume change reflects fluctuations in trading activity. For each task, the model is trained to forecast the cryptocurrency’s price return and volume change for the upcoming days. Model performance is assessed by comparing predictions with actual observations using Mean Squared Error (MSE), which penalizes larger errors, and Mean Absolute Error (MAE), which provides a direct measure of average deviations. 

## **4. Experiment** 

This section analyzes relationships between cryptocurrency markets and sentiment trends on Twitter and TikTok to answer **RQ1** . Integrating sentiment from both platforms improved forecast accuracy for Bitcoin and Dogecoin. We explore how social media signals reflect and potentially indicate price and volume changes. 

## _4.1. Cluster Analysis Results_ 

The cluster analysis of tweets was performed using K-means on TF-IDF data reduced to two principal components. 

In Figure 4 a, distinct themes and patterns emerge across the identified clusters. These patterns provide insights into how Twitter sentiment relates to cryptocurrency price returns and volume changes. The _Bitcoin_ and _Stock_ clusters are the largest, suggesting that discussions around Bitcoin and the stock market are highly influential in shaping sentiment. Tweets 

16 

in the _Bitcoin_ cluster likely focus on cryptocurrency developments, Bitcoin price fluctuations, and news related to market events, which may directly correlate with price movements and volume changes in the cryptocurrency market. Similarly, the _Stock_ group offers a context that could also influence cryptocurrency sentiment, particularly when there is a global shock [70, 71]. The close proximity between the _Stock_ , _Inflation_ , and _Elon_ clusters points to the interconnectedness of stock market sentiment, economic conditions like inflation, and the influence of public figures such as Elon Musk. Musk’s statements often lead to shifts in cryptocurrency sentiment [48]. 

In Figure 4 b reveals five distinct clusters: _Market_ , _Bitcoin_ , _Rate_ , _Inflation_ , and _Bank_ . The _Market_ cluster aggregates discussions that pertain to overall market conditions, suggesting a broad focus on general economic and trading sentiments. The _Bitcoin_ cluster indicates a concentrated discourse on the flagship cryptocurrency, reflecting its prominence and influence. The _Rate_ and _Inflation_ clusters highlight topics related to macroeconomic factors, with _Rate_ focusing on interest rates and related financial policies, and _Inflation_ capturing concerns about rising prices and economic uncertainty. Finally, the _Bank_ cluster gathers content related to institutional finance, regulatory frameworks, and traditional banking operations. 

## _4.2. Rolling window coherence between crypto prices/volumes and sentiment_ 

This section examines the behavior of three selected cryptocurrencies BTC, DOGE, and USDT in relation to TikTok and Twitter sentiment across different time scales. BTC is included due to its status as the largest cryptocurrency by market capitalization [72, 73]. DOGE is chosen for its speculative nature and the unique influence of social media on its price movements, 

17 

**==> picture [371 x 564] intentionally omitted <==**

**----- Start of picture text -----**<br>
0.4 oe. fae Wetaseat “e, th . e°<br>«88° F8: oa . oJ ee ef<br>e . Elon veyh, 0 3 e $29, ee e<br>0.2 ° rs. J ° @ & 08g, sie «eet .<br>ee e e' ; ous, e ° he os #. See « ° e<br>ee 0 “ep 2% eo Market e ere . e<br>“8 Sa@% 0° ae ee<br>we : 3K. 2, ” #48 ry 4° eve 82 ecae °<br>0.0<br>oo oPege' “see teas Fe "2 °s* Hyg e*<br>Inflation AER Gey 0,2 ee eee 8 ny, 3?<br>Bitcoin<br>Sef eemne Ke am Wee<br>_ 0.2<br>e * ve ESS ~° Rar gee e e<br>Stock<br>FA ier, nc<br>0ste a SAS yc _- Cia y i<br>0.4<br>0.6<br>0.6 0.4 0.2 0.0 0.2 0.4 0.6 0.8<br>Principal Component 1 (28.01% Variance)<br>(a) Twitter Cluster<br>0.6<br>e e . a: e e<br>0.4 oe :<br>eee? Satte® soe *. e<br>Lr} ° e ee o6'oo:ce . ° .. a. ee<br>° Bitcoin ef ee? e & e Me° © ©<br>0.2 eeeec@: .oe ay~ ° M0 se ©2 Sa SB acteo o8a fo ofa ry heS ene. ..e ee<br>*., 8° Sy"ee e ba . sRfa anteTe* a.VA - ofrf x Oy4 Inflation Ct ee EGE “@G0© .ee- aa)<br>0.0 ° eo . a. Market oe 83s Bank moe ot ef AIRY °<br>7 48 “ss Pee. a yn e<br>- 0.2 - . * Pes 2.37 0 a °. 7<br>01 Rate eRe. *<br>°e ote S85 Se: e<br>ones oe °° Ne °<br>_ 0.4 Ue ae<br>0.6<br>0.4 0.2 0.0 0.2 0.4 0.6 0.8<br>Principal Component 1 (3.45% Variance)<br>18<br>(b) TikTok Cluster<br>Principal Component 2 (10.00% Variance)<br>Principal Component 2 (2.83% Variance)<br>**----- End of picture text -----**<br>


Figure 4: Cluster graphs based on the LDA results for Twitter and TikTok data. 

making it a prime example of sentiment-driven volatility [48, 74]. USDT, as a stablecoin, is analyzed for its relatively stable price behavior, offering insights into how sentiment interacts with low-volatility assets [75]. 

## _4.2.1. Price Return Coherence with Sentiment_ 

**BTC** : Figures 5a and 5b represent the coherence between Bitcoin price returns and sentiment trends on TikTok and Twitter, respectively. 

Figures 5a show a significant positive coherence between TikTok sentiment and Bitcoin returns in long-term windows from November 2021 to April 2022. This correlation suggests that positive TikTok sentiment is linked to rising Bitcoin returns during these periods, likely due to sustained public interest and the platform’s younger user base [76]. However, short-term coherence (7 and 14-day windows) is highly volatile, indicating that short-term TikTok sentiment fluctuations do not consistently align with immediate price movements. Overall, long-term coherence is mostly negative, with occasional positive spikes in January 2023, September 2023, and early 2024. This may result from content creators focusing on trending coins over Bitcoin to attract engagement, causing a disconnect between sentiment and price dynamics [21]. 

In contrast, Figures 5b exhibits an initial negative coherence between Twitter sentiment and Bitcoin returns, suggesting a counter-cyclical relationship where negative sentiment coincides with high Bitcoin prices. This implies that Twitter users may react to elevated Bitcoin prices with skepticism or caution. Over time, long-term coherence becomes predominantly positive, indicating that Twitter sentiment aligns with Bitcoin trends over longer horizons [77, 78]. 

The early positive coherence on TikTok can be partly attributed to Bit- 

19 

coin prices remaining relatively high despite a decline after November 2021, maintaining public interest and optimism. TikTok’s younger users, more open to new investment opportunities, likely boosted sentiment-driven engagement during this period [76]. 

Throughout the entire period, long-term coherence between TikTok sentiment and Bitcoin returns is largely negative, with few positive instances. This trend suggests that TikTok sentiment generally diverges from Bitcoin returns over extended timescales. One reason may be that TikTok creators prioritize trending coins with recent price surges over Bitcoin, leading to a mismatch between sentiment and price dynamics [21]. Additionally, sharp declines in coherence after positive peaks indicate that temporary Bitcoin enthusiasm among TikTok’s younger audience fades quickly as prices fluctuate. 

**DOGE** : Figures 6a and 6b illustrate the coherence between Dogecoin price returns and sentiment trends on Tiktok and Twitter, respectively. 

In the short term, the coherence of TikTok and Twitter sentiment shows significant variability, with frequent shifts between positive and negative values. TikTok sentiment registers 25 peaks in total, which is fewer than the 45 peaks observed in Twitter sentiment. This suggests that Twitter sentiment exerts a more frequent and pronounced short-term effect on DOGE price returns, characterized by a highly reactive relationship often driven by temporary events such as responses to trending topics or market news. The greater number of peaks in Twitter sentiment coherence implies that Twitter users tend to respond quickly and intensely to short-term changes in the cryptocurrency market. TikTok emerged as a promotional platform for 

20 

**==> picture [390 x 332] intentionally omitted <==**

**----- Start of picture text -----**<br>
0.2 Window size: 128 Window size: 256<br>0.1<br>0.0<br>0.1<br>0.2<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(a) Bitcoin price returns and TikTok sentiment coherence<br>0.15 Window size: 128 Window size: 256<br>0.10<br>0.05<br>0.00<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(b) Bitcoin price returns and Twitter sentiment coherence<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


Figure 5: Rolling window for Bitcoin price in Long-term Coherence 

21 

DOGE during the summer of 2020 [4], while Musk’s tweets have been found to positively influence the returns and trading volume of DOGE [48]. 

**==> picture [390 x 314] intentionally omitted <==**

**----- Start of picture text -----**<br>
1.0 Window size: 7 Peaks (Total: 20) Window size: 14 Peaks (Total: 5)<br>0.5<br>0.0<br>0.5<br>1.0<br>2022-01 2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>Date<br>(a) Dogecoin price returns and TikTok sentiment coherence<br>1.0<br>Window size: 7 Peaks (Total: 38) Window size: 14 Peaks (Total: 7)<br>0.5<br>0.0<br>0.5<br>2022-01 2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


(b) Dogecoin price returns and Twitter sentiment coherence 

Figure 6: Rolling window for Dogecoin price in Short-term Coherence 

**USDT** : Figures 7a and 7b illustrate the coherence between USDT price returns and sentiment trends on Tiktok and Twitter, respectively. 

In the long term, coherence values for TikTok sentiment remain relatively stable and hover close to zero, with only minor positive and negative fluctuations. This indicates that TikTok sentiment does not exhibit a consistent or significant relationship with USDT price movements over extended periods. 

22 

In contrast, coherence values for Twitter sentiment show a similar stability but with a noticeable upward shift beginning in mid-2022, suggesting a gradual increase in alignment between Twitter sentiment and USDT price returns. This upward trend could indicate that Twitter sentiment became more closely associated with long-term shifts in USDT prices. Both TikTok and Twitter coherence figures show a sharp change around April 2023, which may correspond to broader market or regulatory events affecting USDT. This observation aligns with findings from Osman et al. [79], who noted that significant co-movement with sentiment and stablecoin. 

## _4.2.2. Volume Change Coherence with Sentiment_ 

**BTC** : Figures 8a and 8b illustrate the coherence between Bitcoin volume changes and sentiment trends on Tiktok and Twitter, respectively. 

In Fig.8a, the coherence between TikTok sentiment and Bitcoin volume changes is relatively weak overall. Over the long term, coherence values are predominantly centered around zero, indicating minimal alignment between TikTok sentiment and BTC trading activity. However, notable periods of stronger positive and negative coherence are observed, particularly during early 2023 and late 2023, when changes in TikTok sentiment aligned more closely with BTC volume fluctuations. These temporary alignments may reflect heightened social media attention or specific events that captured user interest in Bitcoin. Despite these sporadic peaks, most coherence values are negative, suggesting that TikTok sentiment generally lacks a sustained or consistent influence on BTC trading volume over extended periods. Instead, its impact appears limited to brief bursts of alignment during high-interest periods, likely driven by trend-focused content creation on the platform. 

23 

**==> picture [390 x 332] intentionally omitted <==**

**----- Start of picture text -----**<br>
0.15 Window size: 128 Window size: 256<br>0.10<br>0.05<br>0.00<br>0.05<br>0.10<br>0.15<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(a) USDT price returns and TikTok sentiment coherence<br>Window size: 128 Window size: 256<br>0.1<br>0.0<br>0.1<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(b) USDT price returns and Twitter sentiment coherence<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


Figure 7: Rolling window for USDT price in Long-term Coherence 

24 

Similarly, in Fig.8b, coherence between Twitter sentiment and BTC volume changes also remains weak in the long term, with values largely stable and near zero. Slight positive intervals are observed, most notably in early 2024, indicating occasional alignment between Twitter sentiment and BTC trading activity. However, these instances are minimal and inconsistent, underscoring Twitter’s limited influence on long-term volume trends. Mai et al. [80] reported similar findings, noting a weak correlation between social media activity and Bitcoin trading volume, particularly during periods of heightened engagement. 

**DOG** : Figures 9a and 9b illustrate the coherence between Dogecoin volume changes and sentiment trends on Tiktok and Twitter, respectively. 

In the short term, 43 peaks are observed in TikTok sentiment coherence, which is fewer than the 53 peaks found in Twitter sentiment coherence. This suggests that Twitter sentiment may exert a more frequent and reactive impact on DOGE trading volume, likely due to its function as a platform for real-time news and market conversations. The higher number of coherence peaks in Twitter sentiment reflects the tendency of Twitter users to respond quickly and intensely to short-term market changes. Ante [48] found that tweets related to DOGE consistently lead to significant positive returns and increased trading volume. This evidence supports the idea that Twitter sentiment can amplify short-term trading activity in the cryptocurrency market by rapidly mirroring shifts in trader sentiment and market focus. 

**USDT** : Figures 10a and 10b illustrate the coherence between USDT volume changes and sentiment trends on Tiktok and Twitter, respectively. 

In the long term, TikTok sentiment coherence exhibits a slight upward 

25 

**==> picture [390 x 332] intentionally omitted <==**

**----- Start of picture text -----**<br>
Window size: 128 Window size: 256<br>0.1<br>0.0<br>0.1<br>0.2<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(a) Bitcoin volume change and TikTok sentiment coherence<br>0.2 Window size: 128 Window size: 256<br>0.1<br>0.0<br>0.1<br>0.2<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>Date<br>(b) Bitcoin volume change and Twitter sentiment coherence<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


Figure 8: Rolling window for Bitcoin volume in Long-term Coherence 

26 

**==> picture [390 x 332] intentionally omitted <==**

**----- Start of picture text -----**<br>
1.0<br>Window size: 7 Peaks (Total: 38) Window size: 14 Peaks (Total: 5)<br>0.5<br>0.0<br>0.5<br>1.0<br>2022-01 2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(a) Dogecoin volume change and TikTok sentiment coherence<br>Window size: 7 Peaks (Total: 46) Window size: 14 Peaks (Total: 7)<br>0.5<br>0.0<br>0.5<br>1.0<br>2022-01 2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(b) Dogecoin volume change and Twitter sentiment coherence<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


Figure 9: Rolling window for Dogecoin volume in Short-term Coherence 

27 

shift beginning in mid-2022, suggesting a closer alignment with USDT trading volume. This trend may reflect increased social media engagement surrounding stablecoins. Au et al. [81] highlight that the stability and widespread adoption of stablecoins like Tether are heavily influenced by public trust, reserve backing, and their ability to maintain price stability. Conversely, Twitter sentiment coherence remains negative during this period, indicating a misalignment with USDT trading activity. 

**==> picture [390 x 331] intentionally omitted <==**

**----- Start of picture text -----**<br>
Window size: 128 Window size: 256<br>0.2<br>0.1<br>0.0<br>0.1<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(a) USDT volume change and TikTok sentiment coherence<br>Window size: 128 Window size: 256<br>0.1<br>0.0<br>0.1<br>0.2<br>0.3<br>2022-04 2022-07 2022-10 2023-01 2023-04 2023-07 2023-10 2024-01 2024-04<br>(b) USDT volume change and Twitter sentiment coherence<br>Coherence<br>Coherence<br>**----- End of picture text -----**<br>


Figure 10: Rolling window for USDT volume in Long-term Coherence 

28 

- _4.3. Dynamic connectedness among sentiment and cryptocurrency prices and volumes_ 

## _4.3.1. Unit root test_ 

The unit root test results presented in Table 2, performed using the Augmented Dickey-Fuller (ADF) technique, reveal statistically significant coefficients for all variables at the 1% significance level, suggesting that all-time series are stationary at the first difference. These preliminary results justify the use of DCC-GARCH-based connectedness models in the study, as it requires strict stationarity. 

## _4.3.2. Dynamic Connectedness and Pairwise Network Analysis_ 

The network graphs in Figs. 11 and 12 further illustrate these dynamics. BTC, ETH, and SOL are the strongest transmitters of price return shocks, while XRP and DOGE act as net receivers. For volume changes, DOGE is the primary transmitter, influencing SOL and sentiment indices. Sentiment indices show limited outward influence but are highly sensitive to external shocks, consistent with Ji et al. [39]. The ETH-to-XRP connection observed in the network graph suggests evolving market relationships, aligning with Koutmos [82], who highlighted strong interdependencies among cryptocurrencies. 

Smales [14] emphasizes that large-market-cap cryptocurrencies like BTC and ETH serve as conduits for risk transmission, influencing smaller assets through market reactions and media coverage. DOGE, despite its lower market capitalization, exhibits dual roles: it is a significant receiver of price return shocks and a primary transmitter of volume changes. These findings reinforce DOGE’s speculative nature and its unique position within the 

29 

market. 

Our results partially align with Li et al. [83], who noted that smallermarket-cap cryptocurrencies often transmit spillovers to larger ones. XRP follows this pattern, while DOGE deviates, emerging as the largest receiver of price return shocks but a key transmitter of volume changes. Fig. 12 illustrates DOGE’s impact on SOL volume and sentiment indices, while ETH volume also acts as a key transmitter to TikTok sentiment. These findings align with Balcilar et al. [84], who emphasized the critical role of volume in shaping market dynamics. The results highlight the interconnected nature of cryptocurrency markets and the importance of considering both price and volume dynamics in understanding market relationships. 

## **5. Forecasting** 

Given TikTok’s influence on altcoins and Twitter’s broader impact on the cryptocurrency market, this section introduces a prediction task to assess the predictive power of sentiment across different time scales to answer **RQ2** . Through this analysis, we aim to determine how sentiment data from these platforms can enhance forecasting accuracy and provide insights into sentiment’s role in driving market trends. 

## _5.0.1. Time-Series Forecasting with Transformer-based Model_ 

This section outlines the methodology utilized to predict cryptocurrency price returns and volume changes using the `MOMENT` model, as described by Goswami et al. [85]. The `MOMENT` model employs transformer models pre-trained on a masked time series prediction task, incorporating innovations such as masked representation learning and cross-modal transfer learn- 

30 

**==> picture [390 x 390] intentionally omitted <==**

**----- Start of picture text -----**<br>
Strongest Links<br>Tiktok Sentiment Sentiment-Price Links<br>Weakest Links<br>Senders<br>Twitter Sentiment Receivers<br>BTCPRC<br>XRPPRC<br>USDTPRC<br>ETHPRC<br>SOLPRC<br>DOGPRC<br>USDCPRC<br>**----- End of picture text -----**<br>


Figure 11: Network graph for connectedness among sentiment and prices 

31 

**==> picture [390 x 390] intentionally omitted <==**

**----- Start of picture text -----**<br>
Strongest Links<br>Twitter Sentiment Sentiment-Volume Links<br>USDTVOL Weakest Links<br>Senders<br>Receivers<br>SOLVOL<br>DOGVOL<br>XRPVOL<br>ETHVOL<br>Tiktok Sentiment<br>USDCVOL<br>BTCVOL<br>**----- End of picture text -----**<br>


Figure 12: Network graph for connectedness among sentiment and volumes 

32 

ing. The model excels in various time-series tasks, including classification, anomaly detection, imputation, and long-horizon forecasting, outperforming the latest models like Time-LLM [86] and GPT4TS [87] as well as ARIMA. 

## _5.0.2. Experiment Setup_ 

The target variables are the daily returns and volume changes for each specific cryptocurrency. The data is partitioned into training, validation, and testing sets, with 60% allocated for training, 10% for validation, and 30% for testing, following the methodology recommended by Xu and Goodacre [88]. Additionally, we employ the wavelet method to decompose the cryptocurrency data into multiple time scales: 7, 14, 32, 64, 128, and 256. Each forecasting scenario considered Twitter sentiment, TikTok sentiment, and a combination of both Twitter and TikTok sentiment. We trained model each 10 epochs for 100 epochs in sum. 

## _5.0.3. Results_ 

Here, we use _MOMENTTwitter_ as our baseline, given extensive research leveraging Twitter sentiment for cryptocurrency forecasting [77, 47, 89, 90]. In contrast, TikTok sentiment remains underexplored, making Twitter sentiment a suitable benchmark for assessing TikTok’s performance. The model was trained separately with each sentiment dataset, and the fit distributions for each metric were compared to the baseline. Comparative results are presented in Table 3. 

In forecasting Bitcoin price returns (BTCPRC), the combined sentiment model ( _MOMENTTwitter,TikTok_ ) consistently yields lower MSE and MAE across short-, medium-, and long-term horizons. Notably, in the long term, 

33 

the combined model outperforms the Twitter-only model by roughly 20%, demonstrating that integrating diverse sentiment sources enhances predictive accuracy. For Bitcoin trading volume (BTCVOL), the combined model again produces the lowest error values, capturing trading dynamics more effectively [91]. 

For DOGPRC, _MOMENTTikTok_ achieves the lowest errors in the short term, outperforming _MOMENTTwitter_ by about 35%. In the medium term, Twitter sentiment aligns more closely with Dogecoin’s price movements. Over the long term, the combined model delivers superior performance, reflecting DOGE’s speculative nature and providing a stronger signal for forecasting DOGE trading volume [92, 79]. 

For the stablecoin group, none of the sentiment indicators show significant forecasting improvements, likely due to their inherent stability and low volatility. As these assets are typically pegged to traditional currencies, market fluctuations are minimal, reducing the predictive relevance of sentimentbased models [93]. This result underscores that while sentiment signals are impactful for volatile cryptocurrencies, their influence on stablecoins is limited. 

## _5.1. Case Study_ 

The figures illustrate predictions for Dogecoin prices using TikTok (Figure 13) and Twitter (Figure 14) sentiment score as input signals. Both sets of predictions indicate that sentiments from TikTok and Twitter can follow Dogecoin’s price trends. However, significant differences emerge during periods of rapid price increases, such as in mid-October 2022. These variations highlight the importance of platform-specific sentiments in reflecting market 

34 

behavior. This suggests that TikTok, with its younger and trend-sensitive user base, may be more effective in capturing speculative price surges. For traders, the results imply that incorporating TikTok sentiment could be useful for monitoring short-term price fluctuations. For instance, speculative investors might rely more heavily on TikTok sentiment to identify quick price movements, while institutional or long-term investors may benefit from using both TikTok and Twitter sentiments to gain a broader understanding of market dynamics. 

Figure 13: Prediction DOG price with Tiktok 

## **6. Conclusion** 

This paper builds a framework that integrates Twitter and TikTok sentiment to analyze investor mood and cryptocurrency behavior. By combining traditional and multimodal sentiment methods, we captured TikTok’s rapid sentiment shifts and Twitter’s longer-term discussions. Results highlight 

35 

Figure 14: Prediction on DOG price with Twitter 

their complementary roles: TikTok sentiment strongly predicts short-term speculative assets like Dogecoin, while Twitter aligns better with Bitcoin’s medium- to long-term trends. Additionally, merging both platforms consistently improved forecasting accuracy, clarifying social media’s influence on cryptocurrency markets. Future research could integrate additional social media platforms, news sources, and blockchain metrics, alongside macroeconomic factors and regulatory events, to provide a more comprehensive understanding of cryptocurrency market dynamics and reduce platform-specific biases. 

## **References** 

- [1] R. Caferra and D. Vidal-Tomás, “Who raised from the abyss? a comparison between cryptocurrency and stock market dynamics during the covid-19 pandemic,” _Finance Research Letters_ , vol. 43, p. 101954, 2021. 

36 

- [2] T. Pečiulis, N. Ahmad, A. N. Menegaki, and A. Bibi, “Forecasting of cryptocurrencies: Mapping trends, influential sources, and research themes,” _Journal of Forecasting_ , 2024. 

- [3] I. Yousaf, L. Pham, and J. W. Goodell, “The connectedness between meme tokens, meme stocks, and other asset classes: Evidence from a quantile connectedness approach,” _Journal of International Financial Markets, Institutions and Money_ , vol. 82, p. 101694, 2023. 

- [4] A. Nani, “The doge worth 88 billion dollars: A case study of dogecoin,” _Convergence_ , vol. 28, no. 6, pp. 1719–1736, 2022. 

- [5] L. Huang, B. Qiao, and D. Zhou, “Are memes a sideshow: Evidence from wallstreetbets,” _Available at SSRN 4785481_ , 2024. 

- [6] S. Bhambhwani, S. Delikouras, G. M. Korniotis _et al._ , _Do fundamentals drive cryptocurrency prices?_ Centre for Economic Policy Research Washington, DC, 2019. 

- [7] B. Biais, C. Bisiere, M. Bouvard, C. Casamatta, and A. J. Menkveld, “Equilibrium bitcoin pricing,” _The Journal of Finance_ , vol. 78, no. 2, pp. 967–1014, 2023. 

- [8] P. Delfabbro, D. L. King, and J. Williams, “The psychology of cryptocurrency trading: Risk and protective factors,” _Journal of behavioral addictions_ , vol. 10, no. 2, pp. 201–207, 2021. 

- [9] M. Sockin and W. Xiong, “A model of cryptocurrencies,” _Management Science_ , vol. 69, no. 11, pp. 6684–6707, 2023. 

37 

- [10] D. Yermack, “Is bitcoin a real currency? an economic appraisal,” in _Handbook of digital currency_ . Elsevier, 2024, pp. 29–40. 

- [11] D. G. Baur, K. Hong, and A. D. Lee, “Bitcoin: Medium of exchange or speculative assets?” _Journal of International Financial Markets, Institutions and Money_ , vol. 54, pp. 177–189, 2018. 

- [12] E. Akyildirim, A. F. Aysan, O. Cepni, and S. P. C. Darendeli, “Do investor sentiments drive cryptocurrency prices?” _Economics Letters_ , vol. 206, p. 109980, 2021. 

- [13] Y. Liu and A. Tsyvinski, “Risks and returns of cryptocurrency,” _The Review of Financial Studies_ , vol. 34, no. 6, pp. 2689–2727, 2021. 

- [14] L. A. Smales, “Investor attention in cryptocurrency markets,” _International Review of Financial Analysis_ , vol. 79, p. 101972, 2022. 

- [15] J. A. Cookson, J. E. Engelberg, and W. Mullins, “Echo chambers,” _The Review of Financial Studies_ , vol. 36, no. 2, pp. 450–500, 2023. 

- [16] J. A. Cookson and M. Niessner, “Why don’t we agree? evidence from a social network of investors,” _The Journal of Finance_ , vol. 75, no. 1, pp. 173–228, 2020. 

- [17] J. Grennan and R. Michaely, “Fintechs and the market for financial analysis,” _Journal of Financial and Quantitative Analysis_ , vol. 56, no. 6, pp. 1877–1907, 2021. 

- [18] R. F. Stambaugh, J. Yu, and Y. Yuan, “The short of it: Investor sen- 

38 

timent and anomalies,” _Journal of financial economics_ , vol. 104, no. 2, pp. 288–302, 2012. 

- [19] H. Chen, P. De, Y. Hu, and B.-H. Hwang, “Wisdom of crowds: The value of stock opinions transmitted through social media,” _The review of financial studies_ , vol. 27, no. 5, pp. 1367–1403, 2014. 

- [20] G. Zhou, “Measuring investor sentiment,” _Annual Review of Financial Economics_ , vol. 10, no. 1, pp. 239–259, 2018. 

- [21] S. Moser and A. Brauneis, “Should you listen to crypto youtubers?” _Finance Research Letters_ , vol. 54, p. 103782, 2023. 

- [22] E. A. Meyer, I. M. Welpe, and P. Sandner, “Testing the credibility of crypto influencers: An event study on bitcoin,” _Finance Research Letters_ , vol. 60, p. 104864, 2024. 

- [23] M. A. Naeem, I. Mbarki, and S. J. H. Shahzad, “Predictive role of online investor sentiment for cryptocurrency market: Evidence from happiness and fears,” _International Review of Economics & Finance_ , vol. 73, pp. 496–514, 2021. 

- [24] K. Lath, “Impact of youtubers on cryptocurrency returns,” _Available at SSRN 4262460_ , 2022. 

- [25] R. Mao and X. Li, “Bridging towers of multi-task learning with a gating mechanism for aspect-based sentiment analysis and sequential metaphor identification,” in _Proceedings of the AAAI conference on artificial intelligence_ , vol. 35, no. 15, 2021, pp. 13 534–13 542. 

39 

- [26] L. Zhu, R. Mao, E. Cambria, and B. J. Jansen, “Neurosymbolic ai for personalized sentiment analysis,” in _Proceedings of HCII_ , 2024. 

- [27] K. Du, F. Xing, R. Mao, and E. Cambria, “Financial sentiment analysis: Techniques and applications,” _ACM Computing Surveys_ , vol. 56, no. 9, pp. 1–42, 2024. 

- [28] S. Fatemi and Y. Hu, “A comparative analysis of fine-tuned llms and few-shot learning of llms for financial sentiment analysis,” _arXiv preprint arXiv:2312.08725_ , 2023. 

- [29] B. Zhang, H. Yang, T. Zhou, M. Ali Babar, and X.-Y. Liu, “Enhancing financial sentiment analysis via retrieval augmented large language models,” in _Proceedings of the fourth ACM international conference on AI in finance_ , 2023, pp. 349–356. 

- [30] B. Zhang, H. Yang, and X.-Y. Liu, “Instruct-fingpt: Financial sentiment analysis by instruction tuning of general-purpose large language models,” _arXiv preprint arXiv:2306.12659_ , 2023. 

- [31] N. Hu, P. Liang, and X. Yang, “Whetting all your appetites for financial tasks with one meal from gpt? a comparison of gpt, finbert, and dictionaries in evaluating sentiment analysis,” _A Comparison of GPT, FinBERT, and Dictionaries in Evaluating Sentiment Analysis (July 26, 2023)_ , 2023. 

- [32] R. Sawhney, P. Mathur, A. Mangal, P. Khanna, R. R. Shah, and R. Zimmermann, “Multimodal multi-task financial risk forecasting,” in _Proceed-_ 

40 

_ings of the 28th ACM international conference on multimedia_ , 2020, pp. 456–465. 

- [33] P. Mathur, A. Neerkaje, M. Chhibber, R. Sawhney, F. Guo, F. Dernoncourt, S. Dutta, and D. Manocha, “Monopoly: Financial prediction from monetary policy conference videos using multimodal cues,” in _Proceedings of the 30th ACM International Conference on Multimedia_ , 2022, pp. 2276–2285. 

- [34] L. Cao, “Ai in finance: challenges, techniques, and opportunities,” _ACM Computing Surveys (CSUR)_ , vol. 55, no. 3, pp. 1–38, 2022. 

- [35] J. Fry and E.-T. Cheah, “Negative bubbles and shocks in cryptocurrency markets,” _International Review of Financial Analysis_ , vol. 47, pp. 343– 352, 2016. 

- [36] S. Corbet, B. Lucey, and L. Yarovaya, “Datestamping the bitcoin and ethereum bubbles,” _Finance Research Letters_ , vol. 26, pp. 81–88, 2018. 

- [37] N. A. Kyriazis, “A survey on empirical findings about spillovers in cryptocurrency markets,” _Journal of Risk and Financial Management_ , vol. 12, no. 4, p. 170, 2019. 

- [38] S. Yi, Z. Xu, and G.-J. Wang, “Volatility connectedness in the cryptocurrency market: Is bitcoin a dominant cryptocurrency?” _International Review of Financial Analysis_ , vol. 60, pp. 98–114, 2018. 

- [39] Q. Ji, E. Bouri, C. K. M. Lau, and D. Roubaud, “Dynamic connectedness and integration in cryptocurrency markets,” _International Review of Financial Analysis_ , vol. 63, pp. 257–272, 2019. 

41 

- [40] N. Aslanidis, A. F. Bariviera, and A. Perez-Laborda, “Are cryptocurrencies becoming more interconnected?” _Economics Letters_ , vol. 199, p. 109725, 2021. 

- [41] T. Aste, “Cryptocurrency market structure: connecting emotions and economics,” _Digital Finance_ , vol. 1, no. 1, pp. 5–21, 2019. 

- [42] D. Bourghelle, F. Jawadi, and P. Rozin, “Do collective emotions drive bitcoin volatility? a triple regime-switching vector approach,” _Journal of Economic Behavior & Organization_ , vol. 196, pp. 294–306, 2022. 

- [43] I. Georgoula, D. Pournarakis, C. Bilanakos, D. Sotiropoulos, and G. M. Giaglis, “Using time-series and sentiment analysis to detect the determinants of bitcoin prices,” _Available at SSRN 2607167_ , 2015. 

- [44] M. S. U. Miah, M. M. Kabir, T. B. Sarwar, M. Safran, S. Alfarhood, and M. Mridha, “A multimodal approach to cross-lingual sentiment analysis with ensemble of transformer and llm,” _Scientific Reports_ , vol. 14, no. 1, p. 9603, 2024. 

- [45] G. Fatouros, J. Soldatos, K. Kouroumali, G. Makridis, and D. Kyriazis, “Transforming sentiment analysis in the financial domain with chatgpt,” _Machine Learning with Applications_ , vol. 14, p. 100508, 2023. 

- [46] W. K. Härdle, C. R. Harvey, and R. C. Reule, “Understanding cryptocurrencies,” pp. 181–208, 2020. 

- [47] T. Saleem, U. Yaqub, and S. Zaman, “Twitter sentiment analysis and bitcoin price forecasting: implications for financial risk management,” _The Journal of Risk Finance_ , vol. 25, no. 3, pp. 407–421, 2024. 

42 

- [48] L. Ante, “How elon musk’s twitter activity moves cryptocurrency markets,” _Technological Forecasting and Social Change_ , vol. 186, p. 122112, 2023. 

- [49] A. Bouteska, P. Hajek, M. Z. Abedin, and Y. Dong, “Effect of twitter investor engagement on cryptocurrencies during the covid-19 pandemic,” _Research in International Business and Finance_ , vol. 64, p. 101850, 2023. 

- [50] Z. Cheng and Y. Li, “Like, comment, and share on tiktok: Exploring the effect of sentiment and second-person view on the user engagement with tiktok news videos,” _Social Science Computer Review_ , vol. 42, no. 1, pp. 201–223, 2024. 

- [51] L. Cervi, “Tik tok and generation z,” _Theatre, dance and performance training_ , vol. 12, no. 2, pp. 198–204, 2021. 

- [52] A. D. Jagolinzer, “Market and regulatory implications of social identity cohorts: a discussion of crypto influencers,” _Review of Accounting Studies_ , pp. 1–20, 2024. 

- [53] A. Radford, J. W. Kim, T. Xu, G. Brockman, C. McLeavey, and I. Sutskever, “Robust speech recognition via large-scale weak supervision,” in _International conference on machine learning_ . PMLR, 2023, pp. 28 492–28 518. 

- [54] H. Touvron, L. Martin, K. Stone, P. Albert, A. Almahairi, Y. Babaei, N. Bashlykov, S. Batra, P. Bhargava, S. Bhosale _et al._ , “Llama 

43 

   - 2: Open foundation and fine-tuned chat models,” _arXiv preprint arXiv:2307.09288_ , 2023. 

- [55] S. Min, X. Lyu, A. Holtzman, M. Artetxe, M. Lewis, H. Hajishirzi, and L. Zettlemoyer, “Rethinking the role of demonstrations: What makes in-context learning work?” _arXiv preprint arXiv:2202.12837_ , 2022. 

- [56] J. Wei, X. Wang, D. Schuurmans, M. Bosma, F. Xia, E. Chi, Q. V. Le, D. Zhou _et al._ , “Chain-of-thought prompting elicits reasoning in large language models,” _Advances in neural information processing systems_ , vol. 35, pp. 24 824–24 837, 2022. 

- [57] D. H. Ackley, G. E. Hinton, and T. J. Sejnowski, “A learning algorithm for boltzmann machines,” _Cognitive science_ , vol. 9, no. 1, pp. 147–169, 1985. 

- [58] G. Wang, C. Liu, E. Sbai, M. S. Sheng, J. Hu, and M. Tao, “Interrelations between bitcoin market sentiment, crude oil, gold, and the stock market with bitcoin prices: Vision from the hedging market,” _Studies in Economics and Finance_ , 2024. 

- [59] E. J. Hu, Y. Shen, P. Wallis, Z. Allen-Zhu, Y. Li, S. Wang, L. Wang, and W. Chen, “Lora: Low-rank adaptation of large language models,” _arXiv preprint arXiv:2106.09685_ , 2021. 

- [60] K. Wang, Q. Wu, L. Song, Z. Yang, W. Wu, C. Qian, R. He, Y. Qiao, and C. C. Loy, “Mead: A large-scale audio-visual dataset for emotional talking-face generation,” in _European Conference on Computer Vision_ . Springer, 2020, pp. 700–717. 

44 

- [61] D. M. Blei and J. D. Lafferty, “A correlated topic model of science,” 2007. 

- [62] A. Jeyaraj and A. H. Zadeh, “Evolution of information systems research: Insights from topic modeling,” _Information & Management_ , vol. 57, no. 4, p. 103207, 2020. 

- [63] E. Bouri, P. Molnár, G. Azzi, D. Roubaud, and L. I. Hagfors, “On the hedge and safe haven properties of bitcoin: Is it really more than a diversifier?” _Finance Research Letters_ , vol. 20, pp. 192–198, 2017. 

- [64] S. Corbet, A. Meegan, C. Larkin, B. Lucey, and L. Yarovaya, “Exploring the dynamic relationships between cryptocurrencies and other financial assets,” _Economics letters_ , vol. 165, pp. 28–34, 2018. 

- [65] R. Engle, “Dynamic conditional correlation: A simple class of multivariate generalized autoregressive conditional heteroskedasticity models,” _Journal of business & economic statistics_ , vol. 20, no. 3, pp. 339–350, 2002. 

- [66] D. Gabauer, “Volatility impulse response analysis for dcc-garch models: The role of volatility transmission mechanisms,” _Journal of Forecasting_ , vol. 39, no. 5, pp. 788–796, 2020. 

- [67] X. Deng, V. Bashlovkina, F. Han, S. Baumgartner, and M. Bendersky, “What do llms know about financial markets? a case study on reddit market sentiment analysis,” in _Companion Proceedings of the ACM Web Conference 2023_ , 2023, pp. 107–110. 

45 

- [68] J. Smailović, M. Grčar, N. Lavrač, and M. Žnidaršič, “Predictive sentiment analysis of tweets: A stock market application,” in _HumanComputer Interaction and Knowledge Discovery in Complex, Unstructured, Big Data: Third International Workshop, HCI-KDD 2013, Held at SouthCHI 2013, Maribor, Slovenia, July 1-3, 2013. Proceedings_ . Springer, 2013, pp. 77–88. 

- [69] F. Xing, D. H. Hoang, and D.-V. Vo, “High-frequency news sentiment and its application to forex market prediction,” in _Proceedings of the 54th Hawaii International Conference on System Sciences (HICSS)_ , 2020. 

- [70] X. Wang, X. Chen, and P. Zhao, “The relationship between bitcoin and stock market,” _International Journal of Operations Research and Information Systems (IJORIS)_ , vol. 11, no. 2, pp. 22–35, 2020. 

- [71] K. Q. Nguyen, “The correlation between the stock market and bitcoin during covid-19 and other uncertainty periods,” _Finance research letters_ , vol. 46, p. 102284, 2022. 

- [72] E. A. Meyer, P. Sandner, B. Cloutier, and I. M. Welpe, “High on bitcoin: Evidence of emotional contagion in the youtube crypto influencer space,” _Journal of Business Research_ , vol. 164, p. 113850, 2023. 

- [73] R. Böhme, N. Christin, B. Edelman, and T. Moore, “Bitcoin: Economics, technology, and governance,” _Journal of economic Perspectives_ , vol. 29, no. 2, pp. 213–238, 2015. 

- [74] U. W. Chohan, “A history of dogecoin,” _Discussion Series: Notes on the 21st Century_ , 2021. 

46 

- [75] L. Ante, I. Fiedler, and E. Strehle, “The influence of stablecoin issuances on cryptocurrency markets,” _Finance Research Letters_ , vol. 41, p. 101867, 2021. 

- [76] C. Montag, H. Yang, and J. D. Elhai, “On the psychology of tiktok use: A first glimpse from empirical findings,” _Frontiers in public health_ , vol. 9, p. 641673, 2021. 

- [77] O. Kraaijeveld and J. De Smedt, “The predictive power of public twitter sentiment for forecasting cryptocurrency prices,” _Journal of International Financial Markets, Institutions and Money_ , vol. 65, p. 101188, 2020. 

- [78] V. Karalevicius, N. Degrande, and J. De Weerdt, “Using sentiment analysis to predict interday bitcoin price movements,” _The Journal of Risk Finance_ , vol. 19, no. 1, pp. 56–75, 2018. 

- [79] M. B. Osman, C. Urom, K. Guesmi, and R. Benkraiem, “Economic sentiment and the cryptocurrency market in the post-covid-19 era,” _International Review of Financial Analysis_ , vol. 91, p. 102962, 2024. 

- [80] F. Mai, Q. Bai, J. Shan, X. S. Wang, and R. H. Chiang, “The impacts of social media on bitcoin performance,” 2015. 

- [81] C. H. Au, G. Li, W.-S. Hsu, P.-H. Shieh, and K. M. Law, “Characteristics of proliferating cryptocurrencies: a comparative study between stable and non-stable cryptocurrencies,” _Enterprise Information Systems_ , p. 2356771, 2024. 

47 

- [82] D. Koutmos, “Return and volatility spillovers among cryptocurrencies,” _Economics Letters_ , vol. 173, pp. 122–127, 2018. 

- [83] Z. Li, Y. Wang, and Z. Huang, “Risk connectedness heterogeneity in the cryptocurrency markets,” _Frontiers in Physics_ , vol. 8, p. 243, 2020. 

- [84] M. Balcilar, E. Bouri, R. Gupta, and D. Roubaud, “Can volume predict bitcoin returns and volatility? a quantiles-based approach,” _Economic Modelling_ , vol. 64, pp. 74–81, 2017. 

- [85] M. Goswami, K. Szafer, A. Choudhry, Y. Cai, S. Li, and A. Dubrawski, “Moment: A family of open time-series foundation models,” _arXiv preprint arXiv:2402.03885_ , 2024. 

- [86] M. Jin, S. Wang, L. Ma, Z. Chu, J. Y. Zhang, X. Shi, P.-Y. Chen, Y. Liang, Y.-F. Li, S. Pan _et al._ , “Time-llm: Time series forecasting by reprogramming large language models,” _arXiv preprint arXiv:2310.01728_ , 2023. 

- [87] T. Zhou, P. Niu, L. Sun, R. Jin _et al._ , “One fits all: Power general time series analysis by pretrained lm,” _Advances in neural information processing systems_ , vol. 36, pp. 43 322–43 355, 2023. 

- [88] Y. Xu and R. Goodacre, “On splitting training and validation set: a comparative study of cross-validation, bootstrap and systematic sampling for estimating the generalization performance of supervised learning,” _Journal of analysis and testing_ , vol. 2, no. 3, pp. 249–262, 2018. 

48 

- [89] K. Wołk, “Advanced social media sentiment analysis for short-term cryptocurrency price prediction,” _Expert Systems_ , vol. 37, no. 2, p. e12493, 2020. 

- [90] N. Aslam, F. Rustam, E. Lee, P. B. Washington, and I. Ashraf, “Sentiment analysis and emotion detection on cryptocurrency related tweets using ensemble lstm-gru model,” _Ieee Access_ , vol. 10, pp. 39 313–39 324, 2022. 

- [91] Z. Zhou, Z. Song, H. Xiao, and T. Ren, “Multi-source data driven cryptocurrency price movement prediction and portfolio optimization,” _Expert Systems with Applications_ , vol. 219, p. 119600, 2023. 

- [92] J. Li and Z. Li, “Sentiment, social media, and meme stock return predictability,” _Social Media, and Meme Stock Return Predictability (June 21, 2024)_ , 2024. 

- [93] B. Łęt, K. Sobański, W. Świder, and K. Włosik, “What drives the popularity of stablecoins? measuring the frequency dynamics of connectedness between volatile and stable cryptocurrencies,” _Technological Forecasting and Social Change_ , vol. 189, p. 122318, 2023. 

- [94] U. Q. Bajra and F. Aliu, “Deciphering the cryptocurrency conundrum: investigating speculative characteristics and volatility,” _Finance Research Letters_ , vol. 58, p. 104589, 2023. 

- [95] B. D. Feinstein and K. Werbach, “The impact of cryptocurrency regulation on trading markets,” _Journal of Financial Regulation_ , vol. 7, no. 1, pp. 48–99, 2021. 

49 

- [96] J. Wang, F. Ma, E. Bouri, and Y. Guo, “Which factors drive bitcoin volatility: Macroeconomic, technical, or both?” _Journal of Forecasting_ , vol. 42, no. 4, pp. 970–988, 2023. 

50 

Table 2: Results of Unit Root for Price and Volume 

|**Variable**|**ADF Statistics**|**Jarque-Bera**|
|---|---|---|
|**Price**|||
|BTCPRC|638.16***|-9.73**|
|ETHPRC|541.12***|-9.42**|
|SOLPRC|1476.42***|-9.32**|
|DOGPRC|6694.37***|-9.95**|
|XRPPRC|219593.15***|-9.60**|
|USDCPRC|4560786.4***|-14.41**|
|USDTPRC|50821.13***|-11.85**|
|**Volume**|||
|BTCVOL|7099.2***|-9.74**|
|ETHVOL|172.26***|-13.67**|
|SOLVOL|1015519.61***|-13.12**|
|DOGVOL|98.6***|-15.35**|
|XRPVOL|309.11***|-14.77**|
|USDCVOL|22584.28***|-13.66**|
|USDTVOL|517.65***|-12.28**|
|**Sentiment**|||
|Twitter Sentiment|129.0381***|-6.8333**|
|TikTok Sentiment|15.1845***|-8.0815**|



51 

Table 3: Forecasting with Twitter and TikTok Sentiment - Price and Volume 

|**Window Size**<br>**Metric**|**P**<br>**BTCPRC**<br>**MSE**<br>**MAE**|**rice**<br>**DOGPRC**<br>**MSE**<br>**MAE**|**Vol**<br>**BTCVOL**<br>**MSE**<br>**MAE**|**ume**<br>**DOGVOL**<br>**MSE**<br>**MAE**|
|---|---|---|---|---|
|Short-term (7)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.373<br>0.792<br>1.280<br>0.695<br>**1.126**<br>**0.619**|1.063<br>0.721<br>**0.682**<br>**0.647**<br>0.870<br>0.697|1.301<br>0.779<br>1.387<br>0.822<br>**1.081**<br>**0.713**|0.864<br>0.649<br>0.943<br>0.689<br>**0.787**<br>**0.625**|
|Short-term (14)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.380<br>0.794<br>1.285<br>0.698<br>**1.135**<br>**0.623**|1.078<br>0.725<br>**0.885**<br>**0.653**<br>1.008<br>0.688|1.310<br>0.782<br>1.394<br>0.824<br>**1.092**<br>**0.717**|0.880<br>0.655<br>0.955<br>0.694<br>**0.801**<br>**0.632**|
|Medium-term (32)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.303<br>0.709<br>1.310<br>0.705<br>**1.153**<br>**0.628**|**0.913**<br>**0.661**<br>1.102<br>0.699<br>1.047<br>0.728|1.337<br>0.791<br>1.404<br>0.825<br>**1.111**<br>**0.725**|0.916<br>0.667<br>0.973<br>0.698<br>0.956<br>0.641|
|Medium-term (64)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.286<br>0.705<br>1.395<br>0.810<br>**1.122**<br>**0.620**|**0.902**<br>**0.652**<br>1.069<br>0.704<br>1.060<br>0.703|1.334<br>0.805<br>1.350<br>0.799<br>**1.087**<br>**0.717**|0.920<br>0.675<br>0.929<br>0.671<br>0.898<br>0.632|
|Long-term (128)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.276<br>0.716<br>1.390<br>0.825<br>**1.110**<br>**0.621**|1.055<br>0.689<br>1.038<br>0.712<br>**0.892**<br>**0.651**|1.351<br>0.817<br>1.281<br>0.707<br>**1.089**<br>**0.720**|0.923<br>0.688<br>0.902<br>0.656<br>**0.803**<br>**0.633**|
|Long-term (256)<br>_MOMENTTwitter_<br>_MOMENTTikTok_<br>_MOMENTTwitter,TikTok_|1.283<br>0.714<br>1.400<br>0.820<br>**1.124**<br>**0.629**|1.070<br>0.693<br>1.035<br>0.726<br>**0.907**<br>**0.668**|1.339<br>0.823<br>1.250<br>0.728<br>**1.091**<br>**0.737**|0.923<br>0.700<br>0.916<br>0.674<br>**0.813**<br>**0.654**|



52 

