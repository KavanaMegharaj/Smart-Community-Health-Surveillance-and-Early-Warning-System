from django.core.management.base import BaseCommand
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, precision_score, recall_score, f1_score

from analytics_extensions.ml.synthetic_data import generate_training_data
from analytics_extensions.ml.model import OutbreakRiskModel


class Command(BaseCommand):
    help = (
        "Trains the Phase 2 XGBoost outbreak-risk model on domain-informed "
        "synthetic data and saves it to analytics_extensions/ml/model_artifacts/. "
        "See synthetic_data.py for why synthetic data is used and how to "
        "swap in real historical data later."
    )

    def add_arguments(self, parser):
        parser.add_argument("--samples", type=int, default=6000)

    def handle(self, *args, **options):
        n = options["samples"]
        self.stdout.write(f"Generating {n} synthetic training examples...")
        X, y = generate_training_data(n_samples=n)

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42, stratify=y
        )

        self.stdout.write("Training XGBoost classifier...")
        model = OutbreakRiskModel.train(X_train, y_train)

        probs = model.booster.predict_proba(X_test)[:, 1]
        preds = (probs >= 0.5).astype(int)
        auc = roc_auc_score(y_test, probs)
        precision = precision_score(y_test, preds, zero_division=0)
        recall = recall_score(y_test, preds, zero_division=0)
        f1 = f1_score(y_test, preds, zero_division=0)

        model.save()

        self.stdout.write(self.style.SUCCESS("Model trained and saved."))
        self.stdout.write(f"  Test set outbreak rate : {y_test.mean():.3f}")
        self.stdout.write(f"  ROC-AUC                : {auc:.4f}")
        self.stdout.write(f"  Precision              : {precision:.4f}")
        self.stdout.write(f"  Recall                 : {recall:.4f}")
        self.stdout.write(f"  F1                     : {f1:.4f}")
        self.stdout.write(
            "\nNote: metrics are against held-out synthetic data, not real "
            "outbreak history — quote them as pipeline-validation numbers, "
            "not real-world accuracy, when explaining this to your mentor."
        )
