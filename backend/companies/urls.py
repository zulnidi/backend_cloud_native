from django.urls import include, path
from rest_framework.routers import DefaultRouter

from companies.views import CompanyViewSet, MaterialListingViewSet, health

router = DefaultRouter()
router.register(r'companies', CompanyViewSet, basename='companies')
router.register(r'materials', MaterialListingViewSet, basename='materials')

urlpatterns = [
    path('health/', health),
    path('', include(router.urls)),
]
