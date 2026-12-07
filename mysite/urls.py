"""URL configuration for mysite project."""

from django.contrib import admin
from django.urls import include, path

from . import views

urlpatterns = [
    path("version/", views.version, name="version"),
    path("polls/", include("polls.urls")),
    path("admin/", admin.site.urls),
]
