from torch import nn
from torchvision.models import EfficientNet_B0_Weights, efficientnet_b0


def make_model(class_count, pretrained=False):
    weights = EfficientNet_B0_Weights.IMAGENET1K_V1 if pretrained else None
    model = efficientnet_b0(weights=weights)
    final = model.classifier[-1]
    model.classifier[-1] = nn.Linear(final.in_features, class_count)
    return model
