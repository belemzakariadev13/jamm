# CV Scoring Model Training

## Architecture proposée

### 1. Modèle de Classification de CV
- **Input**: Texte du CV + Description du poste
- **Output**: Score 0-100 + Analyse détaillée
- **Modèle**: Fine-tuning de BERT/RoBERTa pour la classification

### 2. Extraction d'informations
- **NER (Named Entity Recognition)**: Extraire nom, email, expérience, compétences
- **Modèle**: spaCy ou Hugging Face NER models

### 3. Scoring hybride
- **Règles métier**: Mots-clés, expérience, compétences
- **Machine Learning**: Similarité sémantique, classification

## Technologies recommandées

### Local AI Stack
- **Ollama**: Pour exécuter des modèles locaux (Llama, Mistral)
- **Hugging Face Transformers**: Pour fine-tuning
- **spaCy**: Pour NER et NLP
- **Sentence Transformers**: Pour similarité sémantique

### Pipeline d'entraînement
1. **Collecte de données**: CV annotés avec scores
2. **Préprocessing**: Nettoyage, tokenization
3. **Fine-tuning**: Adapter le modèle aux CV
4. **Évaluation**: Métriques de précision
5. **Déploiement**: API locale ou intégration

## Avantages
- ✅ **Confidentialité**: Données restent locales
- ✅ **Personnalisation**: Modèle adapté à votre domaine
- ✅ **Coûts**: Pas de frais API récurrents
- ✅ **Performance**: Modèle optimisé pour vos besoins

## Inconvénients
- ❌ **Ressources**: Nécessite GPU/CPU puissant
- ❌ **Temps**: Entraînement prend du temps
- ❌ **Maintenance**: Mise à jour du modèle

Voulez-vous que je commence l'implémentation ?