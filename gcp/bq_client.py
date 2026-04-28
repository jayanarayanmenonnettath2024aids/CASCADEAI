from google.cloud import bigquery
import os


class BigQueryClient:
    def __init__(self, project: str):
        self.client = bigquery.Client(project=project)

    def insert_event(self, dataset: str, table: str, row: dict):
        table_id = f"{self.client.project}.{dataset}.{table}"
        errors = self.client.insert_rows_json(table_id, [row])
        if errors:
            print(f"BigQuery insert errors: {errors}")
        else:
            print(f"Inserted event {row.get('event_id')} into {table_id}")

    def insert_pattern(self, dataset: str, table: str, row: dict):
        table_id = f"{self.client.project}.{dataset}.{table}"
        errors = self.client.insert_rows_json(table_id, [row])
        if errors:
            print(f"BigQuery pattern insert errors: {errors}")
        else:
            print(f"Inserted pattern {row.get('pattern_id')} into {table_id}")
