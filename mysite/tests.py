import tempfile
from pathlib import Path

from django.test import SimpleTestCase, override_settings
from django.urls import reverse


class VersionEndpointTests(SimpleTestCase):
    def test_version_reads_file_on_every_request(self):
        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            with override_settings(BASE_DIR=base):
                (base / "VERSION").write_text("1.2.3\n", encoding="utf-8")
                response = self.client.get(reverse("version"))
                self.assertEqual(response.status_code, 200)
                self.assertEqual(
                    response.json(), {"version": "1.2.3", "app": "ee471-cicd-playground"}
                )

                (base / "VERSION").write_text("2.0.0\n", encoding="utf-8")
                self.assertEqual(self.client.get(reverse("version")).json()["version"], "2.0.0")

    def test_version_unknown_without_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            with override_settings(BASE_DIR=Path(tmp)):
                response = self.client.get(reverse("version"))
        self.assertEqual(response.json()["version"], "unknown")


class HelloEndpointTests(SimpleTestCase):
    def test_hello_with_name(self):
        response = self.client.get(reverse("hello"), {"name": "Ali"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Hello, Ali!"})

    def test_hello_without_name_returns_400(self):
        response = self.client.get(reverse("hello"))
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json(), {"error": "name query parameter is required"})

    def test_hello_with_empty_name_returns_400(self):
        response = self.client.get(reverse("hello"), {"name": ""})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json(), {"error": "name query parameter is required"})

    def test_hello_with_blank_name_returns_400(self):
        response = self.client.get(reverse("hello"), {"name": "   "})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json(), {"error": "name query parameter is required"})

    def test_hello_strips_surrounding_whitespace(self):
        response = self.client.get(reverse("hello"), {"name": "  Ali  "})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"message": "Hello, Ali!"})
