from flask import Flask, request, jsonify

app = Flask(__name__)

@app.route('/predict', methods=['POST'])
def predict():
    data = request.json['produits']
    predictions = []
    for p in data:
        stock = p['stock_actuel']
        seuil = p['seuil_alerte']
        if stock <= seuil:
            quantite = max(0, (seuil * 2) - stock)
            priorite = 1 if stock < seuil * 0.5 else 2
        else:
            quantite = 0
            priorite = 3
        predictions.append({
            'produit_id': p['id'],
            'code': p['code'],
            'designation': p['designation'],
            'quantite_recommandee': int(quantite),
            'priorite': priorite
        })
    predictions = [p for p in predictions if p['quantite_recommandee'] > 0]
    return jsonify({'predictions': predictions})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5002, debug=True)