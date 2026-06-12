# **Product Vision: MarketMind India (Project Artha)**

## **🚀 Executive Summary**

**MarketMind India** is an autonomous financial intelligence engine designed specifically for the Indian stock market (NSE/BSE). It is not a news aggregator; it is a **Causal Inference Engine**.

While Bloomberg Terminal provides speed and ChatGPT provides summaries, MarketMind provides **Contextual Propagation**. It answers: *"If Crude Oil hits $90/barrel, which Indian paint company loses the most margin, and which adhesive company sees a valuation compression?"*

## **🧪 The "Artha" Methodology: Research & Process**

To replicate a human analyst, the system follows a specific cognitive process. We do not just "read" news; we "place" it in a graph.

### **1\. The Ingestion Protocol (The "Filter")**

* **Problem:** 90% of financial news is noise (reposted press releases, generic market wraps).  
* **Solution:** We implement a **Semantic Density Score**.  
  * *Low Density:* "Sensex falls 200 points amid global cues." (Discard)  
  * *High Density:* "RBI raises Repo Rate by 25bps; mentions 'sticky core inflation'." (Ingest)  
  * **Process:** The Event Parser uses NLP (Named Entity Recognition) to extract specific ISINs (e.g., INE002A01018 for Reliance) and specifically ignores generic sector fluff unless distinct data points are present.

### **2\. The Knowledge Graph (The "Map")**

This is the core IP. We map the Indian Economy as a directed graph $G(V, E)$.

* **Vertices (**$V$**):** Companies (Tata Motors), Commodities (Steel), Macro Factors (Repo Rate), People (N. Chandrasekaran).  
* **Edges (**$E$**):** Weighted relationships.  
  * Tata Steel \--(Supplies To)--\> Maruti Suzuki (Weight: 0.8)  
  * Asian Paints \--(Correlated inversely with)--\> Crude Oil (Weight: \-0.9)  
  * HDFC Bank \--(Highly sensitive to)--\> Repo Rate (Weight: 1.0)

### **3\. The Propagation Algorithm (The "3rd Degree")**

When a node vibrates (news event), we propagate the shockwave:

1. **Impact Event:** "Indonesian government bans Palm Oil exports."  
2. **1st Degree (Direct):** Adani Wilmar (Edible Oil) \-\> Stock acts volatile.  
3. **2nd Degree (Input Cost):** FMCG Snack companies (Britannia, ITC) \-\> Margins under pressure (Palm oil is a key ingredient in biscuits).  
4. **3rd Degree (Valuation Context):** Packaging companies (Polyplex) might see lower volume growth if FMCG volumes contract due to price hikes.

### **4\. Narrative Consistency (The "Bullshit Detector")**

Analysts track management credibility. MarketMind quantifies it.

* **Q1 Call:** CEO says "We will not dilute equity."  
* **Q3 News:** "Board approves QIP for ₹2000 Cr."  
* **Action:** System flags **"Credibility Discount"** and alerts users to reduce P/E multiple targets.

## **🧩 The 5-Layer Architecture**

### **1\. Event Ingestion & Tagging (The Senses)**

* **Goal:** Turn noise into signal.  
* **Mechanism:** A robust cron architecture that scrapes, parses, and tags news from Indian financial sources (MoneyControl, LiveMint, Exchange Filings/XBRL) in real-time.  
* **Key Components:** Event Parser, Entity Linker, Delta Detector.

### **2\. Narrative Intelligence (The Brain)**

* **Goal:** Connect dots over time.  
* **Mechanism:** Instead of treating news as isolated incidents, we build a "Timeline." If a CEO promised 15% growth 3 quarters ago and now guides 8%, the Contradiction Tracker flags the broken thesis.

### **3\. Financial Cognition (The Quant)**

* **Goal:** Ground stories in numbers.  
* **Mechanism:** Agents that read P\&L statements and Earnings Call transcripts. The Ratio Delta Engine doesn't just show PE ratios; it explains *why* the PE expanded based on the narrative layer.

### **4\. Portfolio & Interface (The Face)**

* **Goal:** Actionable insights.  
* **Mechanism:** A "Thesis Watcher" that alerts users not just on price drops, but on "Thesis Breaks."  
  * *Example:* "You bought Zomato for profitability growth. Latest news suggests they are burning cash on a new vertical. Thesis Risk: High."

### **5\. Macro & Sectoral (The Context)**

* **Goal:** The big picture.  
* **Mechanism:** Agents that track sector-wide trends (e.g., "EV Adoption in India") and macro-economic shifts (RBI Repo Rate impact on banking NIMs).

## **🎯 Target Audience**

1. **Retail Investors:** Who need protection from FOMO and narrative spinning.  
2. **PMS & Boutique Funds:** Who need to automate the grunt work of tracking quarterly deltas across 50+ companies.  
3. **Financial Creators:** Who need structured data to write newsletters and analysis quickly.