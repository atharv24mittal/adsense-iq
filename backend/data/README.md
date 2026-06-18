# Folding in real data (optional — the model already trains on a feature-realistic synthetic set)

train.py auto-blends in a real subset if you drop one here as `real_subset.csv`, with columns
matching the FEATURES list in train.py (cta_strength, headline_len_score, urgency_score,
flesch_norm, emotion_words, power_words, text_density, has_image, word_count_norm,
exclaim_count, number_present, question_present, gen_z, millennials, parents, professionals,
high_income, students) plus a "clicked" 0/1 column.

The Avazu/Criteo files on Kaggle (train.gz / train.txt) do NOT have these columns directly —
they have ad-platform fields (device id, site id, app category, hour, banner position, etc.),
not ad-copy text features. There's no actual ad headline/description/CTA text in either
dataset, so they can't be mapped onto these specific features without inventing the mapping.

Practical takeaway: this model's value is the real, trained, explainable LightGBM + SHAP
pipeline on a principled synthetic ground-truth — not a claim of having trained on Avazu/Criteo.
If you still want to fold in a real ad-text dataset later, look for one that actually has
headline/description/CTA copy with engagement outcomes (these are rare and usually private/
proprietary at ad networks) rather than Avazu/Criteo, which are platform-log datasets.

On your own machine (NOT in this sandbox — kaggle.com isn't reachable from there), if you
still want a small Avazu sample for experimentation:
    gunzip -c train.gz | head -n 200000 > avazu_200k_raw.csv
You'd need to engineer it onto the FEATURES schema above yourself before dropping it in here.
