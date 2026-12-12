#!/usr/bin/env python3
"""setup.py for cli-anything-holdindex — install with: pip install "git+https://github.com/jaideeprao22/HoldIndex.git#subdirectory=cli" """
from setuptools import setup, find_namespace_packages

with open("cli_anything/holdindex/README.md", "r", encoding="utf-8") as fh:
    long_description = fh.read()

setup(
    name="cli-anything-holdindex",
    version="0.6.0",
    author="Dr. Jaideep Rao M.",
    description="HoldIndex CLI: India's first open-source index that prices every mutual fund investor decision against simply holding. MIT License.",
    long_description=long_description,
    long_description_content_type="text/markdown",
    url="https://github.com/jaideeprao22/HoldIndex",
    license="MIT",
    packages=find_namespace_packages(include=["cli_anything.*"]),
    classifiers=[
        "Development Status :: 4 - Beta",
        "Intended Audience :: Financial and Insurance Industry",
        "Topic :: Office/Business :: Financial :: Investment",
        "License :: OSI Approved :: MIT License",
        "Programming Language :: Python :: 3",
    ],
    python_requires=">=3.10",
    install_requires=["click>=8.0.0"],
    extras_require={"dev": ["pytest>=7.0.0"]},
    entry_points={"console_scripts": ["cli-anything-holdindex=cli_anything.holdindex.holdindex_cli:main"]},
    package_data={"cli_anything.holdindex": ["skills/*.md", "engine/*.js", "README.md"]},
    include_package_data=True,
    zip_safe=False,
)
