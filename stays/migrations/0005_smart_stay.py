from django.db import migrations


def rename_sample(apps, schema_editor):
    apps.get_model("stays", "Hotel").objects.using(schema_editor.connection.alias).filter(
        pk=2, name="The Palm House", city="Lagos"
    ).update(name="Smart Stay Lagos")


class Migration(migrations.Migration):
    dependencies = [("stays", "0004_hotel_logo_hotel_panorama_hotel_video_voucher")]
    operations = [migrations.RunPython(rename_sample, migrations.RunPython.noop)]
