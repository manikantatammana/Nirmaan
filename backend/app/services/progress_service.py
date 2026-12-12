from datetime import date


def calculate_planned_progress(project, milestones):

    today = date.today()
    start = project["start_date"]
    end = project["end_date"]

    if today >= end:
        return 100.0

    if today <= start:
        return 0.0

    points = [(start, 0.0)]

    for milestone in milestones:
        points.append((
            milestone["target_date"],
            float(milestone["target_progress"])
        ))

    if points[-1][0] != end:
        points.append((end, 100.0))

    for i in range(1, len(points)):

        previous_date, previous_progress = points[i - 1]
        next_date, next_progress = points[i]

        if previous_date <= today <= next_date:

            total_days = (next_date - previous_date).days
            elapsed_days = (today - previous_date).days

            progress = previous_progress + (
                elapsed_days / total_days
            ) * (next_progress - previous_progress)

            return round(progress, 2)

    return 100.0